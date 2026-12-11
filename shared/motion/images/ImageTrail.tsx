"use client"

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react"
import { useReducedMotion } from "../hooks/useMotion.ts"

/**
 * Image trail (V2, creative portfolios): thumbnails spawn under the pointer
 * as it moves through the zone, then shrink and fade out.
 *
 * - A fixed pool of `max` <img> elements is reused (no DOM churn); a new
 *   thumbnail appears each time the pointer has travelled `distance` px.
 * - Each thumbnail lives `lifetime` ms (Web Animations API, cancelled on
 *   unmount); the newest is always on top.
 * - Decorative: images are aria-hidden with an empty alt, the zone keeps its
 *   own content (children) for every user.
 * - Disabled on touch / coarse pointers and with reduced motion.
 *
 * Props: images (urls), max (default 8), lifetime (ms, default 900),
 * distance (px, default 80), size (px, default 160), rotate (max deg,
 * default 8), as, className, children.
 */
export default function ImageTrail({
  as: Tag = "div",
  images,
  max = 8,
  lifetime = 900,
  distance = 80,
  size = 160,
  rotate = 8,
  className = "",
  style,
  children,
}: {
  as?: ElementType
  images: string[]
  max?: number
  lifetime?: number
  distance?: number
  size?: number
  rotate?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const key = images.join("|")

  useEffect(() => {
    const root = ref.current
    if (!root || reduced || !images.length) return
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)")
    if (!fine.matches) return
    const pool = Array.from(root.querySelectorAll<HTMLImageElement>(":scope > .pm-trail-img"))
    const running = new Set<Animation>()
    let last: { x: number; y: number } | null = null
    let slot = 0
    let picture = 0
    let layer = 1

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      const rect = root.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      if (last && Math.hypot(x - last.x, y - last.y) < distance) return
      last = { x, y }
      const image = pool[slot]
      slot = (slot + 1) % pool.length
      if (!image) return
      image.src = images[picture]
      picture = (picture + 1) % images.length
      image.style.zIndex = String(layer++)
      const angle = (Math.random() * 2 - 1) * rotate
      const place = `translate(${x - size / 2}px, ${y - (size * 0.75) / 2}px) rotate(${angle.toFixed(1)}deg)`
      const animation = image.animate(
        [
          { opacity: 0, transform: `${place} scale(0.6)` },
          { opacity: 1, transform: `${place} scale(1)`, offset: 0.15 },
          { opacity: 1, transform: `${place} scale(1)`, offset: 0.6 },
          { opacity: 0, transform: `${place} scale(0.85)` },
        ],
        { duration: lifetime, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" },
      )
      running.add(animation)
      animation.onfinish = () => running.delete(animation)
    }
    const onLeave = () => {
      last = null
    }
    root.addEventListener("pointermove", onMove)
    root.addEventListener("pointerleave", onLeave)
    return () => {
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", onLeave)
      running.forEach((animation) => animation.cancel())
      running.clear()
      pool.forEach((image) => image.removeAttribute("src"))
    }
    // images are compared through `key`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, key, max, lifetime, distance, size, rotate])

  return (
    <Tag ref={ref} className={`pm-trail ${className}`} style={{ "--trail-size": `${size}px`, ...style } as CSSProperties}>
      {children}
      {Array.from({ length: Math.max(1, max) }, (_, index) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={index} className="pm-trail-img" alt="" aria-hidden="true" decoding="async" draggable={false} />
      ))}
    </Tag>
  )
}
