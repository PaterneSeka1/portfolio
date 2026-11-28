/**
 * Web Push endpoints accepted from the browser. The server POSTs to this URL
 * when it notifies: only the known push services are allowed (SSRF
 * protection — never an internal address or an arbitrary host).
 */
const PUSH_HOST_SUFFIXES = [
  ".googleapis.com", // Chrome, Edge on Android, Opera… (FCM)
  ".push.apple.com", // Safari / iOS / macOS
  ".push.services.mozilla.com", // Firefox
  ".notify.windows.com", // Edge on Windows (WNS)
];

export const PUSH_CATEGORIES = ["messages", "github", "admin"];

export function isAllowedPushEndpoint(value) {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
  const host = url.hostname.toLowerCase();
  return PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix) && host.length > suffix.length);
}

/** Validates a PushSubscription JSON from the browser (pure). */
export function parseSubscription(input) {
  const endpoint = typeof input?.endpoint === "string" ? input.endpoint : "";
  const p256dh = typeof input?.keys?.p256dh === "string" ? input.keys.p256dh : "";
  const auth = typeof input?.keys?.auth === "string" ? input.keys.auth : "";
  if (endpoint.length > 1024 || !isAllowedPushEndpoint(endpoint)) return { error: "Service de notification non reconnu." };
  if (!/^[A-Za-z0-9_-]{80,100}={0,2}$/.test(p256dh) || !/^[A-Za-z0-9_-]{16,32}={0,2}$/.test(auth)) return { error: "Clés d'abonnement invalides." };
  return { endpoint, p256dh, auth };
}

export function cleanCategories(value) {
  const list = Array.isArray(value) ? value : [];
  return PUSH_CATEGORIES.filter((category) => list.includes(category));
}

/** Short device label ("Android · Chrome"), never the full user agent (pure). */
export function cleanLabel(value) {
  const label = String(value ?? "").replace(/[^\p{L}\p{N} ·()./-]/gu, "").trim().slice(0, 40);
  return label || null;
}
