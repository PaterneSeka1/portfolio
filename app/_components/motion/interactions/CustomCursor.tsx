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
 * Contextual states (V2): any element can set `data-cursor="view|explore|drag|
 * next|prev|close|external"` and an optional `data-cursor-label="…"`; the ring
 * grows into a labelled disc (size, colour, label) while hovering it. Links
 * opening a new tab get the "external" state automatically. Labels repeat
 * visible information only (decorative cursor, aria-hidden).
 *
 * Props: follow (0…1, default 0.18), className, labels (default label per state).
 */
const DEFAULT_LABELS: Record<string, string> = { external: "↗", next: "→", prev: "←", close: "×", drag: "↔" }

export default function CustomCursor({
  follow = springs.cursor,
  className = "",
  labels = DEFAULT_LABELS,
}: {
  follow?: number
  className?: string
  labels?: Record<string, string>
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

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
      // Contextual state: explicit data-cursor, else external links.
      const contextual = native ? null : target?.closest<HTMLElement>("[data-cursor]:not([data-cursor='native']), a[target='_blank']")
      const state = contextual ? contextual.dataset.cursor ?? "external" : ""
      if (root.dataset.state !== state) {
        if (state) root.dataset.state = state
        else delete root.dataset.state
        const text = contextual?.dataset.cursorLabel ?? labels[state] ?? ""
        if (labelRef.current) labelRef.current.textContent = text
        root.toggleAttribute("data-label", Boolean(text))
      }
      loop.start()
    }
    const onLeave = () => root.removeAttribute("data-visible")
    const onDown = () => root.setAttribute("data-pressed", "")
    const onUp = () => root.removeAttribute("data-pressed")
    // V3: a route transition swaps the page under a still pointer: forget the
    // old target's state ("View" label…) until the pointer moves again.
    const onRouteReveal = () => {
      delete root.dataset.state
      root.removeAttribute("data-target")
      root.removeAttribute("data-label")
      root.removeAttribute("data-pressed")
      if (labelRef.current) labelRef.current.textContent = ""
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("pointerup", onUp, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)
    window.addEventListener("pm:route-reveal", onRouteReveal)
    return () => {
      window.removeEventListener("pm:route-reveal", onRouteReveal)
      loop.stop()
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
      document.documentElement.removeEventListener("pointerleave", onLeave)
    }
  }, [follow, labels])

  return (
    <div ref={rootRef} aria-hidden="true" className={`pm-cursor ${className}`}>
      <div ref={ringRef} className="pm-cursor-ring">
        <span />
        <span ref={labelRef} className="pm-cursor-label" />
      </div>
      <div ref={dotRef} className="pm-cursor-dot" />
    </div>
  )
}
