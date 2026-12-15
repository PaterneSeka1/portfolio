/**
 * Inline script run before the first paint (server-rendered), shared by the
 * public layout and the client layer. Neutral module: no "use client", so the
 * server can call it (a client-module function cannot be invoked on the server).
 */
export const BANNER_KEY = "ps-event-banner";
/**
 * Former visitor choices ("Masquer les décors", "Rendu classique"), removed:
 * the seasonal edition always applies. Their leftovers are cleared below.
 */
const LEGACY_DECOR_KEY = "ps-decor-hidden";
const LEGACY_EDITION_COOKIE = "ps-edition";

/** Applies the dismissed banner and clears the former visitor choices. */
export function eventBootScript(bannerId) {
  return `try{var d=document.documentElement;localStorage.removeItem(${JSON.stringify(LEGACY_DECOR_KEY)});if(document.cookie.indexOf(${JSON.stringify(LEGACY_EDITION_COOKIE + "=")})>-1)document.cookie=${JSON.stringify(LEGACY_EDITION_COOKIE + "=; path=/; max-age=0; samesite=lax")};if(localStorage.getItem(${JSON.stringify(BANNER_KEY)})===${JSON.stringify(String(bannerId)).replace(/</g, "\\u003c")})d.dataset.bannerDismissed="1"}catch(e){}`;
}
