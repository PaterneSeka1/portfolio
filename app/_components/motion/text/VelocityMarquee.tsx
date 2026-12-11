"use client"

import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from "react"
import { getVelocity, trackVelocity } from "../core/motion.velocity.ts"
import { useReducedMotion } from "../hooks/useMotion.ts"

/**
 * Marquee driven by the scroll (V2, R1-07 + R2 editorial band).
 * Base speed in px/s; scrolling adds speed with inertia, scrolling up reverses
 * the direction (when `followDirection`), and the band skews slightly with the
 * velocity. Everything eases back to the base speed when the scroll stops.
 *
 * - Pauses off-screen (IntersectionObserver), in hidden tabs (rAF), on hover
 *   and on focus (`pauseOnHover`).
 * - Reduced motion / no JS: a static row (first copy only, clipped). The
 *   preference is followed live (audit M1): switching it stops the loop and
 *   removes the transform; switching back restarts it.
 * - Children are rendered once for assistive technologies; the copies needed
 *   for the loop are aria-hidden.
 *
 * Props: speed (px/s, default 60), boost (extra px/s at full velocity, default
 * 900), direction (1 = leftwards), followDirection, skew (deg at full velocity),
 * gap (CSS length), decorative (aria-hidden on the whole band).
 */
export default function VelocityMarquee({
  speed = 60,
  boost = 900,
  direction = 1,
  followDirection = true,
  skew = 6,
  gap = "3rem",
  pauseOnHover = true,
  decorative = false,
  className = "",
  itemClassName = "",
  style,
  children,
}: {
  speed?: number
  boost?: number
  direction?: 1 | -1
  followDirection?: boolean
  skew?: number
  gap?: string
  pauseOnHover?: boolean
  decorative?: boolean
  className?: string
  itemClassName?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const root = rootRef.current
    const track = trackRef.current
    if (!root || !track || reduced) return
    let frame = 0
    let last = 0
    let offset = 0
    let current = speed * direction
    let visible = false
    let paused = false
    let skewNow = 0
    const stopVelocity = trackVelocity()
    // Loop width cached (reading scrollWidth every frame would force layout).
    let half = track.scrollWidth / 2
    const resize = new ResizeObserver(() => (half = track.scrollWidth / 2))
    resize.observe(track)

    const step = (time: number) => {
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0
      last = time
      const { intensity, direction: scrollDir } = getVelocity()
      const sign = followDirection ? scrollDir * direction : direction
      const target = paused ? 0 : (speed + boost * intensity) * sign
      current += (target - current) * 0.08
      offset = half > 0 ? (offset + current * dt) % half : 0
      if (offset < 0) offset += half
      skewNow += ((paused ? 0 : getVelocity().velocity / 60) * skew - skewNow) * 0.12
      track.style.transform = `translate3d(${-offset}px,0,0) skewX(${(-skewNow).toFixed(2)}deg)`
      frame = visible ? requestAnimationFrame(step) : 0
    }
    const start = () => {
      if (!frame) {
        last = 0
        frame = requestAnimationFrame(step)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) start()
    })
    observer.observe(root)
    const pause = () => (paused = true)
    const resume = () => (paused = false)
    if (pauseOnHover) {
      root.addEventListener("pointerenter", pause)
      root.addEventListener("pointerleave", resume)
      root.addEventListener("focusin", pause)
      root.addEventListener("focusout", resume)
    }
    root.setAttribute("data-running", "")
    return () => {
      observer.disconnect()
      resize.disconnect()
      cancelAnimationFrame(frame)
      stopVelocity()
      root.removeEventListener("pointerenter", pause)
      root.removeEventListener("pointerleave", resume)
      root.removeEventListener("focusin", pause)
      root.removeEventListener("focusout", resume)
      root.removeAttribute("data-running")
      track.style.transform = ""
    }
  }, [reduced, speed, boost, direction, followDirection, skew, pauseOnHover])

  const items = Children.toArray(children)
  const copy = (hidden: boolean, key: string) => (
    <ul key={key} aria-hidden={hidden || undefined} className="pm-vmarquee-list" style={{ gap, paddingRight: gap }}>
      {items.map((child, index) => (
        <li key={index} className={itemClassName}>
          {child}
        </li>
      ))}
    </ul>
  )

  return (
    <div ref={rootRef} aria-hidden={decorative || undefined} className={`pm-vmarquee ${className}`} style={style}>
      <div ref={trackRef} className="pm-vmarquee-track">
        {copy(false, "a")}
        {copy(true, "b")}
      </div>
    </div>
  )
}
