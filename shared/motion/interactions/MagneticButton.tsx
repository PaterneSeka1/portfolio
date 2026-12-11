"use client"

import { useEffect, useRef, type ElementType, type ReactNode } from "react"
import { magnetic as defaults } from "../core/motion.tokens.ts"
import { magneticOffset } from "../core/motion.utils.ts"

/**
 * Pulls its child towards the pointer when it comes close (R2: radius 160 px,
 * strength 0.3, elastic 400 ms return). Wrap any button or link: the child
 * keeps its semantics, focus and click target; only a transform is added.
 * Put `data-magnetic-inner` on an inner element (label, icon) for a parallax
 * depth. Fine pointers + motion allowed only.
 *
 * Props: strength (0…1, default 0.3), radius (px, default 160), className, as.
 */
export default function MagneticButton({
  children,
  strength = defaults.strength,
  radius = defaults.radius,
  className = "",
  as: Tag = "span",
}: {
  children: ReactNode
  strength?: number
  radius?: number
  className?: string
  as?: ElementType
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)")
    let frame = 0
    let centre = { x: 0, y: 0 }
    let inside = false

    const measure = () => {
      const rect = element.getBoundingClientRect()
      const x = Number.parseFloat(element.style.getPropertyValue("--mag-x")) || 0
      const y = Number.parseFloat(element.style.getPropertyValue("--mag-y")) || 0
      centre = { x: rect.left + rect.width / 2 - x, y: rect.top + rect.height / 2 - y }
    }
    const write = (x: number, y: number) => {
      element.style.setProperty("--mag-x", `${x.toFixed(2)}px`)
      element.style.setProperty("--mag-y", `${y.toFixed(2)}px`)
    }
    const release = () => {
      if (!inside) return
      inside = false
      element.removeAttribute("data-tracking")
      write(0, 0)
    }
    const onMove = (event: PointerEvent) => {
      if (!fine.matches || !document.documentElement.hasAttribute("data-motion-active")) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (!inside) measure()
        // Profile pointer factor (--pm-pointer: 0 in minimal / reduced).
        const raw = Number.parseFloat(getComputedStyle(element).getPropertyValue("--pm-pointer"))
        const factor = Number.isNaN(raw) ? 1 : raw
        const offset = magneticOffset(event.clientX - centre.x, event.clientY - centre.y, radius, strength * factor)
        if (offset.x === 0 && offset.y === 0) return release()
        inside = true
        element.setAttribute("data-tracking", "")
        write(offset.x, offset.y)
      })
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("scroll", release, { passive: true })
    document.addEventListener("pointerleave", release)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("scroll", release)
      document.removeEventListener("pointerleave", release)
    }
  }, [radius, strength])

  return (
    <Tag ref={ref} className={`pm-magnetic ${className}`}>
      {children}
    </Tag>
  )
}
