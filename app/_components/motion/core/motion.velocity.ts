/**
 * Shared scroll velocity (V2). One listener for the whole page:
 * - velocity: smoothed px/frame, signed (down > 0), decays back to 0 when the
 *   scroll stops (effects return to rest progressively);
 * - direction: 1 (down) or -1 (up), last non-zero direction;
 * - intensity: |velocity| normalised to 0…1 (clamped).
 * Exposed to CSS as --pm-velocity (-1…1) and --pm-velocity-abs (0…1) on the
 * elements marked [data-velocity] only (writing a custom property on <html>
 * every frame would restyle the whole document), and to JS through
 * subscribeVelocity() / getVelocity(). The loop only runs while the value is
 * not at rest, so an idle page costs nothing.
 */
export interface VelocityState {
  velocity: number
  direction: 1 | -1
  intensity: number
}

type Listener = (state: VelocityState) => void

/** px/frame mapped to intensity 1. */
export const VELOCITY_MAX = 60
const SMOOTHING = 0.18
const DECAY = 0.9

const state: VelocityState = { velocity: 0, direction: 1, intensity: 0 }
const listeners = new Set<Listener>()
let lastY = 0
let raw = 0
let frame = 0
let attached = 0
let targets: HTMLElement[] = []

/** Pure step used by the loop (exported for tests). */
export function stepVelocity(current: number, delta: number, smoothing = SMOOTHING) {
  return current + (delta - current) * smoothing
}

export function normaliseVelocity(velocity: number, max = VELOCITY_MAX) {
  return Math.max(-1, Math.min(1, velocity / max))
}

function tick() {
  frame = 0
  const y = window.scrollY
  raw = y - lastY
  lastY = y
  state.velocity = stepVelocity(state.velocity, raw)
  if (raw === 0) state.velocity *= DECAY
  if (Math.abs(state.velocity) < 0.01) state.velocity = 0
  if (raw !== 0) state.direction = raw > 0 ? 1 : -1
  const normalised = normaliseVelocity(state.velocity)
  state.intensity = Math.abs(normalised)
  const v = normalised.toFixed(3)
  const abs = state.intensity.toFixed(3)
  for (const target of targets) {
    target.style.setProperty("--pm-velocity", v)
    target.style.setProperty("--pm-velocity-abs", abs)
  }
  for (const listener of listeners) listener(state)
  if (state.velocity !== 0 || raw !== 0) frame = requestAnimationFrame(tick)
}

function onScroll() {
  if (frame) return
  // New burst from rest: refresh the (rarely changing) list of CSS consumers.
  if (state.velocity === 0) targets = Array.from(document.querySelectorAll<HTMLElement>("[data-velocity]"))
  frame = requestAnimationFrame(tick)
}

/** Starts tracking (ref-counted). Returns a stop function. */
export function trackVelocity() {
  if (attached++ === 0) {
    lastY = window.scrollY
    window.addEventListener("scroll", onScroll, { passive: true })
  }
  return () => {
    if (--attached > 0) return
    window.removeEventListener("scroll", onScroll)
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    state.velocity = 0
    state.intensity = 0
    for (const target of targets) {
      target.style.removeProperty("--pm-velocity")
      target.style.removeProperty("--pm-velocity-abs")
    }
    targets = []
  }
}

/** Calls `listener` every frame while the velocity changes. */
export function subscribeVelocity(listener: Listener) {
  listeners.add(listener)
  const stop = trackVelocity()
  return () => {
    listeners.delete(listener)
    stop()
  }
}

export const getVelocity = () => state
