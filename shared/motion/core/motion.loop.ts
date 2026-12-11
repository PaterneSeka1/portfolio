/**
 * One shared scroll/resize listener and one requestAnimationFrame for every
 * scroll-linked component (ScrollScene, Parallax, ScrollProgress…).
 * Listeners run at most once per frame and never trigger React renders.
 *
 * Read / write phases (V2): a listener should only READ layout (scrollY,
 * getBoundingClientRect…) and return a function that WRITES (styles,
 * attributes). All reads of the frame run first, then all writes, so the
 * browser computes layout once per frame instead of once per listener
 * (no layout thrashing). Listeners returning nothing still work.
 */
type Write = () => void
type Listener = () => void | Write

const listeners = new Set<Listener>()
let frame = 0

function run() {
  frame = 0
  const writes: Write[] = []
  for (const listener of listeners) {
    const write = listener()
    if (typeof write === "function") writes.push(write)
  }
  for (const write of writes) write()
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(run)
}

export function onScrollFrame(listener: Listener) {
  listeners.add(listener)
  if (listeners.size === 1) {
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule, { passive: true })
  }
  schedule()
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      if (frame) cancelAnimationFrame(frame)
      frame = 0
    }
  }
}

/** Requests one extra pass (after a layout change, for example). */
export const requestScrollFrame = () => schedule()

/**
 * Damped follow loop: calls `step` every frame until it returns false
 * (settled), then stops. Returns a function to start it again.
 */
export function createFollowLoop(step: () => boolean) {
  let id = 0
  const tick = () => {
    id = step() ? requestAnimationFrame(tick) : 0
  }
  return {
    start() {
      if (!id) id = requestAnimationFrame(tick)
    },
    stop() {
      if (id) cancelAnimationFrame(id)
      id = 0
    },
  }
}
