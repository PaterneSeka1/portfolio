"use client"

import { useEffect, useRef } from "react"
import { springs } from "../core/motion.tokens.ts"
import { createFollowLoop } from "../core/motion.loop.ts"

const TARGETS = "a, button, [role='button'], label, summary, select, [data-cursor]"
const SKIP = "input, textarea, [contenteditable='true'], [data-cursor='native']"

/**
 * Cursor follower (R2): a dot glued to the pointer and a ring that follows
 * with inertia, growing over interactive elements. The system cursor is kept
 * (no `cursor: none`): accessibility and precision are unchanged.
 * Mounted only with a fine pointer and motion allowed; decorative (aria-hidden).
 *
 * Props: follow (0…1, default 0.18), className.
 */
export default function CustomCursor({ follow = springs.cursor, className = "" }: { follow?: number; className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const dot = dotRef.current
    const ring = ringRef.current
    if (!root || !dot || !ring) return
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)")
    const pointer = { x: -100, y: -100 }
    const current = { x: -100, y: -100 }

    const loop = createFollowLoop(() => {
      current.x += (pointer.x - current.x) * follow
      current.y += (pointer.y - current.y) * follow
      ring.style.transform = `translate3d(${current.x}px, ${current.y}px, 0)`
      return Math.abs(pointer.x - current.x) > 0.1 || Math.abs(pointer.y - current.y) > 0.1
    })

    const enabled = () => fine.matches && document.documentElement.hasAttribute("data-motion-active")

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !enabled()) {
        root.removeAttribute("data-visible")
        return
      }
      pointer.x = event.clientX
      pointer.y = event.clientY
      dot.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`
      if (!root.hasAttribute("data-visible")) {
        current.x = pointer.x
        current.y = pointer.y
        root.setAttribute("data-visible", "")
      }
      const target = event.target instanceof Element ? event.target : null
      const native = target?.closest(SKIP)
      root.toggleAttribute("data-hidden-native", Boolean(native))
      root.toggleAttribute("data-target", Boolean(!native && target?.closest(TARGETS)))
      loop.start()
    }
    const onLeave = () => root.removeAttribute("data-visible")
    const onDown = () => root.setAttribute("data-pressed", "")
    const onUp = () => root.removeAttribute("data-pressed")

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("pointerup", onUp, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)
    return () => {
      loop.stop()
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
      document.documentElement.removeEventListener("pointerleave", onLeave)
    }
  }, [follow])

  return (
    <div ref={rootRef} aria-hidden="true" className={`pm-cursor ${className}`}>
      <div ref={ringRef} className="pm-cursor-ring">
        <span />
      </div>
      <div ref={dotRef} className="pm-cursor-dot" />
    </div>
  )
}
