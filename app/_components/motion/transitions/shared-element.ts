/**
 * Shared element transition (V3), framework-agnostic DOM helpers.
 * Works in every browser (no View Transitions API): the source visual is
 * cloned into a fixed layer, grows towards the centre of the screen while the
 * route changes, then flies onto the matching element of the new page
 * (same `data-shared` name) — FLIP with transforms only.
 *
 * Elements opt in with `data-shared="<unique name>"` (SharedElement does it).
 */
import { cubic, routeEasings } from "../core/motion.transitions.ts"

export interface SharedFlight {
  name: string
  /** Covers the screen centre while the route changes. */
  grow: (duration: number) => Promise<void>
  /** Lands on the destination element (or fades away if it is absent / off-screen). */
  land: (duration: number) => Promise<void>
  /** Removes the clone immediately (interrupted navigation, timeout). */
  dispose: () => void
}

const settle = (animation: Animation, budget: number) =>
  Promise.race([
    animation.finished.then(() => undefined, () => undefined),
    new Promise<void>((resolve) => window.setTimeout(resolve, budget + 150)),
  ])

/** Visible element carrying `data-shared=name`, closest to the viewport centre. */
export function findShared(name: string, scope: ParentNode = document): HTMLElement | null {
  const centre = window.innerHeight / 2
  let best: HTMLElement | null = null
  let bestDistance = Infinity
  for (const element of scope.querySelectorAll<HTMLElement>(`[data-shared="${CSS.escape(name)}"]`)) {
    if (element.closest(".pm-route")) continue
    const rect = element.getBoundingClientRect()
    if (!rect.width || !rect.height) continue
    if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) continue
    const distance = Math.abs(rect.top + rect.height / 2 - centre)
    if (distance < bestDistance) {
      best = element
      bestDistance = distance
    }
  }
  return best
}

/** Shared visual inside (or around) the clicked link, if any and visible. */
export function sharedSourceOf(anchor: Element): HTMLElement | null {
  const inside = anchor.querySelector<HTMLElement>("[data-shared]")
  const around = anchor.closest<HTMLElement>("[data-shared]")
  const candidate = inside ?? around
  if (!candidate) return null
  const rect = candidate.getBoundingClientRect()
  return rect.width && rect.height && rect.bottom > 0 && rect.top < window.innerHeight ? candidate : null
}

/**
 * Starts a flight from `source` inside `layer` (fixed, above the panels).
 * The clone is inert and hidden from assistive technologies.
 */
export function createFlight(source: HTMLElement, layer: HTMLElement): SharedFlight {
  const name = source.dataset.shared ?? ""
  const rect = source.getBoundingClientRect()
  const radius = getComputedStyle(source.firstElementChild ?? source).borderRadius

  const frame = document.createElement("div")
  frame.className = "pm-shared-flight"
  frame.setAttribute("aria-hidden", "true")
  frame.inert = true
  Object.assign(frame.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius: radius,
  })
  const clone = source.cloneNode(true) as HTMLElement
  clone.removeAttribute("data-shared")
  clone.style.viewTransitionName = "none"
  clone.style.width = `${rect.width}px`
  clone.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"))
  clone.querySelectorAll("img").forEach((image) => {
    image.loading = "eager"
    image.decoding = "sync"
  })
  frame.append(clone)
  layer.append(frame)

  // Stage: centred, aspect preserved, large but never beyond the viewport.
  const vw = window.innerWidth
  const vh = window.innerHeight
  const scale = Math.min((vw * 0.82) / rect.width, (vh * 0.72) / rect.height, 3)
  const stageX = vw / 2 - (rect.left + rect.width / 2)
  const stageY = vh / 2 - (rect.top + rect.height / 2)
  const stage = `translate(${stageX}px, ${stageY}px) scale(${scale})`
  const easing = cubic(routeEasings.morph)
  let current: Animation | null = null
  let disposed = false

  const dispose = () => {
    if (disposed) return
    disposed = true
    current?.cancel()
    frame.remove()
  }

  return {
    name,
    async grow(duration) {
      current = frame.animate([{ transform: "none" }, { transform: stage }], { duration, easing, fill: "forwards" })
      await settle(current, duration)
    },
    async land(duration) {
      if (disposed) return
      const target = name ? findShared(name) : null
      if (!target) {
        current = frame.animate([{ transform: stage, opacity: 1 }, { transform: `${stage} scale(1.06)`, opacity: 0 }], { duration: duration * 0.6, easing, fill: "forwards" })
        await settle(current, duration * 0.6)
        dispose()
        return
      }
      const to = target.getBoundingClientRect()
      const sx = to.width / rect.width
      const sy = to.height / rect.height
      const tx = to.left - rect.left + (to.width - rect.width) / 2
      const ty = to.top - rect.top + (to.height - rect.height) / 2
      // The real element appears exactly when the clone lands on it.
      target.style.visibility = "hidden"
      try {
        current = frame.animate([{ transform: stage }, { transform: `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})` }], { duration, easing, fill: "forwards" })
        await settle(current, duration)
      } finally {
        // Always visible again, even if the flight is interrupted.
        target.style.visibility = ""
      }
      const fade = frame.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" })
      await settle(fade, 140)
      dispose()
    },
    dispose,
  }
}
