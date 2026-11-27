"use client"

/**
 * GSAP adapter (V2). GSAP + ScrollTrigger are loaded on demand (dynamic
 * import, separate chunk): a page or an app that never mounts a GSAP scene
 * never downloads them. Responsibility: choreographies, timelines and
 * scroll-scrubbed scenes. CSS keeps micro-interactions, the kit's own rAF
 * loop keeps pointer effects; never two engines on the same property.
 *
 * Licence: GSAP "Standard no-charge license" (free, including ScrollTrigger,
 * since v3.13) — https://gsap.com/standard-license
 */
import { useEffect, useRef, type RefObject } from "react"

type GsapModule = typeof import("gsap")
export type Gsap = GsapModule["gsap"]
export type ScrollTriggerStatic = typeof import("gsap/ScrollTrigger")["ScrollTrigger"]
export interface GsapEngine {
  gsap: Gsap
  ScrollTrigger: ScrollTriggerStatic
}

let enginePromise: Promise<GsapEngine> | null = null
/** Already-loaded engine (or null): lets other adapters sync without importing GSAP. */
let loaded: GsapEngine | null = null
export const getLoadedGsap = () => loaded

export function loadGsap(): Promise<GsapEngine> {
  enginePromise ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([core, plugin]) => {
    const gsap = core.gsap
    const { ScrollTrigger } = plugin
    gsap.registerPlugin(ScrollTrigger)
    // Mobile address bar show/hide must not recompute every scene.
    ScrollTrigger.config({ ignoreMobileResize: true })
    // Fonts change line heights: measure again once they are ready.
    document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => {})
    loaded = { gsap, ScrollTrigger }
    return loaded
  })
  enginePromise.catch(() => {
    enginePromise = null
  })
  return enginePromise
}


export interface GsapSceneContext extends GsapEngine {
  root: HTMLElement
}

/**
 * Runs `setup` inside a gsap.context scoped to `ref` once GSAP is loaded, and
 * reverts everything it created (tweens, timelines, ScrollTriggers, inline
 * styles) on unmount, on route change or when `enabled` turns false.
 * `onError` runs if GSAP cannot be loaded (fallback to the static layout).
 */
export function useGsapScene(
  ref: RefObject<HTMLElement | null>,
  setup: (context: GsapSceneContext) => void | (() => void),
  { enabled = true, deps = [] as unknown[], onError }: { enabled?: boolean; deps?: unknown[]; onError?: (error: unknown) => void } = {},
) {
  const setupRef = useRef(setup)
  const errorRef = useRef(onError)
  useEffect(() => {
    setupRef.current = setup
    errorRef.current = onError
  })

  useEffect(() => {
    const root = ref.current
    if (!root || !enabled) return
    let cancelled = false
    let revert: (() => void) | undefined
    loadGsap()
      .then((engine) => {
        if (cancelled) return
        let cleanup: void | (() => void)
        const ctx = engine.gsap.context(() => {
          cleanup = setupRef.current({ ...engine, root })
        }, root)
        revert = () => {
          if (typeof cleanup === "function") cleanup()
          ctx.revert()
        }
      })
      .catch((error) => {
        if (!cancelled) errorRef.current?.(error)
      })
    return () => {
      cancelled = true
      revert?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, enabled, ...deps])
}
