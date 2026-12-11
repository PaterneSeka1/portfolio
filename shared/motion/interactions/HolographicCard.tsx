"use client"

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react"
import { createFollowLoop } from "../core/motion.loop.ts"

/**
 * Holographic card (V2, R1-08/R1-09): expressive 3D tilt with independent
 * layers, a glare that follows the pointer, a faint iridescent foil and an
 * edge glow. Writes CSS variables only (no React render per frame):
 *   --rx --ry (deg), --mx --my (0…100 %), --hover (0…1).
 * Inner layers: mark them `data-holo-depth="<px>"` to float above the card.
 *
 * Big angles belong to visuals: keep long texts out of strongly tilted cards
 * (maxTilt ≤ 8 for text cards). Fine pointers only; touch: a short press
 * scale instead. Reduced motion: flat card, no glare.
 *
 * Props: maxTilt (deg, default 14), glare (0…1, default 0.35), foil (bool),
 * follow (0…1 inertia, default 0.12).
 */
export default function HolographicCard({
  as: Tag = "div",
  maxTilt = 14,
  glare = 0.35,
  foil = true,
  follow = 0.12,
  className = "",
  style,
  children,
  ...props
}: {
  as?: ElementType
  maxTilt?: number
  glare?: number
  foil?: boolean
  follow?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
  [key: string]: unknown
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)")
    const target = { rx: 0, ry: 0, mx: 50, my: 50, hover: 0 }
    const current = { ...target }
    const loop = createFollowLoop(() => {
      let moving = false
      for (const key of Object.keys(target) as (keyof typeof target)[]) {
        current[key] += (target[key] - current[key]) * follow
        if (Math.abs(target[key] - current[key]) > 0.01) moving = true
      }
      element.style.setProperty("--rx", `${current.rx.toFixed(2)}deg`)
      element.style.setProperty("--ry", `${current.ry.toFixed(2)}deg`)
      element.style.setProperty("--mx", `${current.mx.toFixed(1)}%`)
      element.style.setProperty("--my", `${current.my.toFixed(1)}%`)
      element.style.setProperty("--hover", current.hover.toFixed(3))
      return moving
    })
    const active = () => fine.matches && document.documentElement.hasAttribute("data-motion-active")
    const onMove = (event: PointerEvent) => {
      if (!active() || event.pointerType !== "mouse") return
      const rect = element.getBoundingClientRect()
      const x = (event.clientX - rect.left) / rect.width
      const y = (event.clientY - rect.top) / rect.height
      target.ry = (x - 0.5) * 2 * maxTilt
      target.rx = -(y - 0.5) * 2 * maxTilt
      target.mx = x * 100
      target.my = y * 100
      target.hover = 1
      loop.start()
    }
    const onLeave = () => {
      Object.assign(target, { rx: 0, ry: 0, mx: 50, my: 50, hover: 0 })
      loop.start()
    }
    element.addEventListener("pointermove", onMove)
    element.addEventListener("pointerleave", onLeave)
    return () => {
      loop.stop()
      element.removeEventListener("pointermove", onMove)
      element.removeEventListener("pointerleave", onLeave)
    }
  }, [maxTilt, follow])

  return (
    <Tag
      ref={ref}
      className={`pm-holo ${foil ? "pm-holo-foil" : ""} ${className}`}
      style={{ "--glare": glare, ...style } as CSSProperties}
      {...props}
    >
      <div className="pm-holo-inner">
        {children}
        <span aria-hidden="true" className="pm-holo-glare" />
      </div>
    </Tag>
  )
}
