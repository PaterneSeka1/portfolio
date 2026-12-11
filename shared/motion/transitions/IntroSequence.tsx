import type React from "react"
import type { ReactNode } from "react"

/**
 * First-visit intro: a mark draws itself, then the curtain lifts (R2 rideau,
 * ~1.9 s total, no fake loading percentage). Pure CSS, server-rendered:
 * - plays only when <html data-intro="full"> (first page of the tab, motion
 *   allowed — set by motionBootScript()),
 * - repeat visits / client navigations: not rendered visible at all,
 * - self-terminating: it hides itself even if JavaScript fails,
 * - never blocks clicks (pointer-events: none) and is aria-hidden.
 * Pair it with hero timelines delayed by var(--intro-offset).
 *
 * `mark` is an <svg> whose polygons/paths get the stroke-draw (pass your logo).
 *
 * V2 — variant "layers": after the drawing, the mark zooms through the screen
 * (the monogram becomes the opening) while the curtain lifts in several
 * coloured layers (`layers`, default 2, colours from --intro-layer-1/2/3).
 * Same total budget (~2.1 s), same guarantees.
 */
export default function IntroSequence({
  mark,
  label,
  variant = "classic",
  layers = 2,
}: {
  mark: ReactNode
  label?: string
  variant?: "classic" | "layers"
  layers?: number
}) {
  return (
    <>
      {variant === "layers" &&
        Array.from({ length: Math.min(3, Math.max(1, layers)) }, (_, index) => (
          <div key={index} aria-hidden="true" className="pm-intro-layer" data-layer={index + 1} style={{ "--l": index + 1 } as React.CSSProperties} />
        ))}
      <div className="pm-intro" data-variant={variant} aria-hidden="true">
        <div className="pm-intro-inner">
          {mark}
          {label ? <p className="pm-intro-label">{label}</p> : null}
        </div>
      </div>
    </>
  )
}
