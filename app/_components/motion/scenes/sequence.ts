/**
 * Declarative scroll timelines (V2), server-safe.
 * A Server Component describes what an element does during a pinned scene;
 * <ScrollSequence> turns these descriptions into one GSAP timeline scrubbed by
 * the scroll. Positions and durations are fractions of the scene (0…1).
 *
 *   <h1 {...seq({ at: 0, dur: 0.4, to: { xPercent: -30, opacity: 0.2 } })}>
 *   <ul {...seq({ at: 0.2, dur: 0.3, targets: "li", stagger: 0.04,
 *                 from: { y: "60vh", opacity: 0 } }, { initial: "hidden" })}>
 *
 * Vars are plain GSAP vars (JSON-serialisable: numbers, strings, including
 * GSAP's "random(-20, 20)" strings). Function values are not supported.
 */
export type SeqVars = Record<string, string | number | boolean | Record<string, string | number>>

export interface SeqStep {
  /** Start position in the scene, 0…1. */
  at: number
  /** Duration, fraction of the scene. Default 0.2. */
  dur?: number
  from?: SeqVars
  to?: SeqVars
  /** GSAP ease name, default "power2.inOut". */
  ease?: string
  /** Selector of descendants to animate instead of the element itself. */
  targets?: string
  /** Seconds-equivalent stagger (fraction of the scene) or GSAP stagger object. */
  stagger?: number | { each?: number; amount?: number; from?: "start" | "center" | "end" | "edges" | "random" | number }
  /** Optional label shown by the Timeline Inspector. */
  label?: string
}

export interface SeqOptions {
  /** "hidden": invisible in the pinned layout until the timeline shows it (no flash before GSAP loads). */
  initial?: "hidden"
}

/** Props marking an element as part of the enclosing ScrollSequence. */
export function seq(steps: SeqStep | SeqStep[], options: SeqOptions = {}) {
  const list = Array.isArray(steps) ? steps : [steps]
  return {
    "data-seq": JSON.stringify(list),
    ...(options.initial === "hidden" ? { "data-seq-initial": "hidden" } : {}),
  }
}

/** Parses and validates a data-seq attribute (invalid entries are dropped). */
export function parseSeq(value: string | null | undefined): SeqStep[] {
  if (!value) return []
  try {
    const parsed = JSON.parse(value)
    const list = Array.isArray(parsed) ? parsed : [parsed]
    return list.filter(
      (step): step is SeqStep =>
        step && typeof step === "object" && typeof step.at === "number" && step.at >= 0 && step.at <= 1 && (step.from || step.to),
    )
  } catch {
    return []
  }
}

/** Labels of a sequence (Timeline Inspector): sorted, unique positions. */
export function seqMarkers(steps: SeqStep[]) {
  return steps
    .map((step) => ({ at: step.at, end: Math.min(1, step.at + (step.dur ?? 0.2)), label: step.label ?? "" }))
    .sort((a, b) => a.at - b.at)
}
