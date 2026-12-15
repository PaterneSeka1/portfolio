/**
 * Inline script run before the first paint (server-rendered), shared by the
 * public layout and the client layer. Neutral module: no "use client", so the
 * server can call it (a client-module function cannot be invoked on the server).
 */
export const DECOR_KEY = "ps-decor-hidden";
export const BANNER_KEY = "ps-event-banner";
/**
 * Visitor preference "rendu classique" (cookie, read by the server so the
 * first render is already classic): removes the whole seasonal edition —
 * composition, palette, banner, decors — until the visitor brings it back.
 */
export const EDITION_COOKIE = "ps-edition";
export const EDITION_CLASSIC = "classic";
/** One year, whole site, first-party only. */
export const EDITION_COOKIE_ATTRIBUTES = "path=/; max-age=31536000; samesite=lax";

/** Applies the visitor's local choices (decors hidden, banner dismissed). */
export function eventBootScript(bannerId) {
  return `try{var d=document.documentElement;if(localStorage.getItem(${JSON.stringify(DECOR_KEY)})==="1")d.dataset.decorHidden="1";if(localStorage.getItem(${JSON.stringify(BANNER_KEY)})===${JSON.stringify(String(bannerId)).replace(/</g, "\\u003c")})d.dataset.bannerDismissed="1"}catch(e){}`;
}
