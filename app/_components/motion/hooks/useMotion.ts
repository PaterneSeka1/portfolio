"use client"

import { useContext, useMemo, useSyncExternalStore } from "react"
import { MotionContext } from "../core/MotionProvider.tsx"
import { getProfile } from "../core/motion.utils.ts"

function mediaStore(query: string) {
  return {
    subscribe(callback: () => void) {
      const list = window.matchMedia(query)
      list.addEventListener("change", callback)
      return () => list.removeEventListener("change", callback)
    },
    get: () => window.matchMedia(query).matches,
  }
}

const reduceStore = mediaStore("(prefers-reduced-motion: reduce)")
const fineStore = mediaStore("(hover: hover) and (pointer: fine)")

/** Live boolean of a media query (false on the server). */
export function useMediaQuery(query: string) {
  const store = useMemo(() => mediaStore(query), [query])
  return useSyncExternalStore(store.subscribe, store.get, () => false)
}

/**
 * True when animations must not run: user choice "reduced", OS setting in
 * "auto" mode, or the "reduced" profile. Works without a MotionProvider
 * (falls back to the OS setting). Server render: true (static first).
 */
export function useReducedMotion() {
  const context = useContext(MotionContext)
  const systemReduced = useSyncExternalStore(reduceStore.subscribe, reduceStore.get, () => true)
  if (context) return !context.allowed
  return systemReduced
}

/** True on devices with a precise hovering pointer (mouse, trackpad). */
export function useFinePointer() {
  return useSyncExternalStore(fineStore.subscribe, fineStore.get, () => false)
}

/** Active profile and preference controls. */
export function useMotionProfile() {
  const context = useContext(MotionContext)
  return context ?? { profile: getProfile(), mode: "auto" as const, allowed: true, setMode: () => {} }
}
