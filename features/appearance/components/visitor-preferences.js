"use client"

/**
 * Visitor preferences of the seasonal editions, shared by every control on
 * the page (banner, footer) and by the decor engines:
 * - "Masquer les décors": ornamental layers and secondary animations only
 *   (localStorage + <html data-decor-hidden>, applied before the first paint
 *   by the boot script). The composition of the edition stays.
 * - "Rendu classique": the whole edition is set aside (cookie read by the
 *   server, so the next render is classic from its first paint).
 * Both are persistent and reversible; closing the banner is independent.
 */
import { useSyncExternalStore } from "react"
import { DECOR_KEY, EDITION_CLASSIC, EDITION_COOKIE, EDITION_COOKIE_ATTRIBUTES } from "../domain/boot.js"

function subscribe(onChange) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-decor-hidden"] })
  return () => observer.disconnect()
}

const readDecorHidden = () => document.documentElement.dataset.decorHidden === "1"

/** True when the visitor hid the decors (same value for every subscriber). */
export function useDecorHidden() {
  return useSyncExternalStore(subscribe, readDecorHidden, () => false)
}

export function setDecorHidden(hidden) {
  try {
    if (hidden) localStorage.setItem(DECOR_KEY, "1")
    else localStorage.removeItem(DECOR_KEY)
  } catch {}
  if (hidden) document.documentElement.dataset.decorHidden = "1"
  else delete document.documentElement.dataset.decorHidden
}

/** Stores (or clears) the classic rendering; the caller refreshes the page. */
export function setClassicRendering(classic) {
  document.cookie = classic
    ? `${EDITION_COOKIE}=${EDITION_CLASSIC}; ${EDITION_COOKIE_ATTRIBUTES}`
    : `${EDITION_COOKIE}=; path=/; max-age=0; samesite=lax`
}
