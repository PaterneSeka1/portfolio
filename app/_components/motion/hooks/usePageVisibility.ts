"use client"

import { useSyncExternalStore } from "react"

const subscribe = (callback: () => void) => {
  document.addEventListener("visibilitychange", callback)
  return () => document.removeEventListener("visibilitychange", callback)
}

/** False while the tab is in the background: pause loops and timers. */
export function usePageVisibility() {
  return useSyncExternalStore(subscribe, () => document.visibilityState === "visible", () => true)
}
