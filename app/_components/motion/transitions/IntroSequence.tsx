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
 */
export default function IntroSequence({ mark, label }: { mark: ReactNode; label?: string }) {
  return (
    <div className="pm-intro" aria-hidden="true">
      <div className="pm-intro-inner">
        {mark}
        {label ? <p className="pm-intro-label">{label}</p> : null}
      </div>
    </div>
  )
}
