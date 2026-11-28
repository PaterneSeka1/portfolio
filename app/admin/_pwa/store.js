"use client"

/**
 * Client state of the PS Admin PWA, shared without a library
 * (useSyncExternalStore): Service Worker, update, installation, network.
 * Nothing sensitive lives here; nothing is persisted except UI conveniences
 * (keys prefixed "ps-admin:" in localStorage, cleared at logout).
 */
import { useSyncExternalStore } from "react"

const listeners = new Set()
const SERVER_STATE = Object.freeze({
  sw: "idle",
  updateReady: false,
  canInstall: false,
  installed: false,
  platform: "other",
  online: true,
  pushSupported: false,
  ready: false,
})
let state = SERVER_STATE

export const pwa = {
  registration: null,
  installEvent: null,
  /** Keys of operations that must not be interrupted by a reload (dirty form, upload). */
  busy: new Set(),
}

export function setPwaState(patch) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

export function getPwaState() {
  return state
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function usePwa() {
  return useSyncExternalStore(subscribe, getPwaState, () => SERVER_STATE)
}

/** Marks an operation as in progress (blocks the "reload for update" action). */
export function markBusy(key, busy = true) {
  if (busy) pwa.busy.add(key)
  else pwa.busy.delete(key)
}

export function detectPlatform(ua = typeof navigator === "undefined" ? "" : navigator.userAgent, maxTouchPoints = typeof navigator === "undefined" ? 0 : navigator.maxTouchPoints) {
  // iPadOS reports itself as macOS: touch support tells them apart.
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1)) return "ios"
  if (/Android/i.test(ua)) return "android"
  if (/Windows|Macintosh|Linux|CrOS/i.test(ua)) return "desktop"
  return "other"
}

export function isStandalone() {
  if (typeof window === "undefined") return false
  return Boolean(window.matchMedia?.("(display-mode: standalone)").matches || window.matchMedia?.("(display-mode: window-controls-overlay)").matches || window.navigator.standalone)
}

export async function promptInstall() {
  const event = pwa.installEvent
  if (!event) return "unavailable"
  pwa.installEvent = null
  setPwaState({ canInstall: false })
  await event.prompt()
  const choice = await event.userChoice.catch(() => ({ outcome: "dismissed" }))
  return choice.outcome
}

/** Activates the waiting Service Worker, then reloads once it controls the page. */
export function applyUpdate() {
  const waiting = pwa.registration?.waiting
  if (!waiting) {
    window.location.reload()
    return
  }
  window.__psAdminReloadOnControllerChange = true
  waiting.postMessage({ type: "SKIP_WAITING" })
}

/** UI conveniences stored on the device (never data, never tokens). */
export const prefs = {
  get(key, fallback = null) {
    try {
      const raw = window.localStorage.getItem(`ps-admin:${key}`)
      return raw === null ? fallback : JSON.parse(raw)
    } catch {
      return fallback
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(`ps-admin:${key}`, JSON.stringify(value))
    } catch {
      /* storage unavailable (private mode): ignore */
    }
  },
}

/** Clears everything PS Admin may have left on the device (logout). */
export async function clearLocalAdminData() {
  try {
    // Session storage: everything of PS Admin. Local storage: only "private" keys
    // (UI conveniences such as the collapsed sidebar are not personal data).
    Object.keys(window.sessionStorage)
      .filter((key) => key.startsWith("ps-admin:"))
      .forEach((key) => window.sessionStorage.removeItem(key))
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith("ps-admin:private:"))
      .forEach((key) => window.localStorage.removeItem(key))
  } catch {
    /* ignore */
  }
  try {
    if ("clearAppBadge" in navigator) await navigator.clearAppBadge()
  } catch {
    /* ignore */
  }
  try {
    // Runtime caches of PS Admin only (the static cache holds icons: kept).
    const keys = await caches.keys()
    await Promise.all(keys.filter((key) => key.startsWith("ps-admin-") && !key.startsWith("ps-admin-static-")).map((key) => caches.delete(key)))
  } catch {
    /* ignore */
  }
}
