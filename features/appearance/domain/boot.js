/**
 * Inline script run before the first paint (server-rendered), shared by the
 * public layout and the client layer. Neutral module: no "use client", so the
 * server can call it (a client-module function cannot be invoked on the server).
 */
export const DECOR_KEY = "ps-decor-hidden";
export const BANNER_KEY = "ps-event-banner";

/** Applies the visitor's local choices (decors hidden, banner dismissed). */
export function eventBootScript(bannerId) {
  return `try{var d=document.documentElement;if(localStorage.getItem(${JSON.stringify(DECOR_KEY)})==="1")d.dataset.decorHidden="1";if(localStorage.getItem(${JSON.stringify(BANNER_KEY)})===${JSON.stringify(String(bannerId)).replace(/</g, "\\u003c")})d.dataset.bannerDismissed="1"}catch(e){}`;
}
