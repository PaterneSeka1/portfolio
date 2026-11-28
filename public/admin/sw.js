/* PS Admin — Service Worker of the administration PWA only.
 *
 * Registered by app/admin/_pwa/PwaRuntime.jsx with scope "/admin"
 * (header Service-Worker-Allowed: /admin, next.config.js). Never registered
 * by the public portfolio.
 *
 * Request policy (explicit, nothing is cached by default):
 *  - Non-GET (Server Actions, uploads, logout): not intercepted.
 *  - Cross-origin: not intercepted.
 *  - Navigations inside /admin: network only. Offline → generic offline page
 *    generated here (no private data, never a stored copy of a page).
 *  - Allowlist (PS Admin icons, manifest): cache first, versioned cache.
 *  - Everything else (RSC/Flight, /api, /_next, images, private media):
 *    not intercepted → regular network, never stored by this worker.
 *
 * Bump VERSION when this file or the allowlisted assets change: the admin
 * then offers a reload (no reinstallation needed).
 */
const VERSION = "2026-11-28.1"
const CACHE_PREFIX = "ps-admin-"
const STATIC_CACHE = `${CACHE_PREFIX}static-${VERSION}`
const SCOPE_PATH = "/admin"
const PRECACHE = [
  "/admin/manifest.webmanifest",
  "/admin/icons/icon-192.png",
  "/admin/icons/icon-512.png",
  "/admin/icons/maskable-512.png",
  "/admin/icons/badge-96.png",
  "/admin/icons/favicon-32.png",
]

function isInScope(url) {
  return url.pathname === SCOPE_PATH || url.pathname.startsWith(`${SCOPE_PATH}/`)
}

/** Only these static, public, non-personal files may be served from the cache. */
function isCacheable(url) {
  return url.origin === self.location.origin && (url.pathname === "/admin/manifest.webmanifest" || /^\/admin\/icons\/[a-z0-9-]+\.png$/.test(url.pathname))
}

/**
 * Pure decision used by the fetch handler (exported for the unit tests).
 * @returns {"ignore"|"navigate"|"cache"}
 */
function classify({ method, mode, url, headers }) {
  if (method !== "GET") return "ignore"
  if (url.origin !== self.location.origin) return "ignore"
  if (mode === "navigate") return isInScope(url) ? "navigate" : "ignore"
  // React Server Component payloads (client navigations, prefetch) are private: never touched.
  if (headers && (headers.get("RSC") || headers.get("Next-Router-Prefetch") || headers.get("Next-Action"))) return "ignore"
  if (isCacheable(url)) return "cache"
  return "ignore"
}

/** Destinations accepted from a notification: same origin, inside /admin. */
function safeAdminUrl(value) {
  try {
    const url = new URL(String(value || SCOPE_PATH), self.location.origin)
    if (url.origin !== self.location.origin || !isInScope(url)) return SCOPE_PATH
    return url.pathname + url.search + url.hash
  } catch {
    return SCOPE_PATH
  }
}

const MONOGRAM =
  '<svg viewBox="0 0 618 768" width="40" height="50" fill="currentColor" aria-hidden="true"><polygon points="0,177 290,0 519,137 519,187 234,361 234,502 165,462 165,322 420,164 290,87 72,220 72,612 0,569"/><polygon points="314,388 618,201 618,282 383,426 383,509 618,366 618,609 355,768 165,653 165,570 355,684 548,568 548,490 359,604 314,578"/></svg>'

/** Generic offline screen: static text only, no private data, no stored page. */
function offlinePage() {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="#0d1b2a"><title>Hors connexion — PS Admin</title><link rel="icon" href="/admin/icons/favicon-32.png"><style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#0d1b2a;color:#e8eef7;font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:max(24px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left))}
main{max-width:380px;text-align:center}.tile{width:72px;height:72px;margin:0 auto 24px;border-radius:22px;display:grid;place-items:center;background:linear-gradient(135deg,#1d4f9e,#133a7c);color:#fff;box-shadow:0 12px 40px rgba(0,0,0,.35)}
h1{font-size:1.35rem;margin:0 0 8px;letter-spacing:-.01em}p{margin:0 0 8px;color:#b4c2d6;font-size:.95rem}ul{margin:16px 0 24px;padding:0;list-style:none;color:#8fa1ba;font-size:.85rem}li{margin:4px 0}
button{appearance:none;border:0;border-radius:12px;background:#2563eb;color:#fff;font:600 1rem/1 inherit;min-height:48px;padding:0 28px;cursor:pointer}button:focus-visible{outline:3px solid #7cb2ff;outline-offset:3px}
.status{margin-top:16px;font-size:.8rem;color:#8fa1ba;min-height:1.2em}@media (prefers-reduced-motion:no-preference){.tile{animation:p 2.4s ease-in-out infinite}@keyframes p{50%{transform:translateY(-4px)}}}
</style></head><body><main><div class="tile">${MONOGRAM}</div><h1>Vous êtes hors connexion</h1><p>Les données de l'administration ne sont pas disponibles sans Internet.</p><ul><li>Aucune donnée privée n'est conservée sur cet appareil.</li><li>Connexion, publication, synchronisation et envoi de fichiers reprendront avec le réseau.</li></ul><button type="button" id="retry">Réessayer</button><p class="status" id="status" role="status" aria-live="polite"></p></main>
<script>const s=document.getElementById("status");function go(){s.textContent="Nouvelle tentative…";location.reload()}document.getElementById("retry").addEventListener("click",go);addEventListener("online",()=>{s.textContent="Connexion rétablie, rechargement…";setTimeout(go,400)});</script></body></html>`
  return new Response(html, {
    status: 503,
    statusText: "Offline",
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  })
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => undefined)
  )
  // No skipWaiting here: the admin asks before switching (forms, uploads in progress).
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      // Only caches owned by PS Admin are cleaned; other caches of the domain are left alone.
      await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== STATIC_CACHE).map((key) => caches.delete(key)))
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => undefined)
      await self.clients.claim()
    })()
  )
})

self.addEventListener("message", (event) => {
  const type = event.data && event.data.type
  if (type === "SKIP_WAITING") self.skipWaiting()
  if (type === "GET_VERSION" && event.ports && event.ports[0]) event.ports[0].postMessage({ version: VERSION })
  if (type === "CLEAR_BADGE" && self.navigator && "clearAppBadge" in self.navigator) self.navigator.clearAppBadge().catch(() => undefined)
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  const url = new URL(request.url)
  const decision = classify({ method: request.method, mode: request.mode, url, headers: request.headers })
  if (decision === "ignore") return

  if (decision === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const preloaded = await event.preloadResponse
          if (preloaded) return preloaded
          return await fetch(request)
        } catch {
          return offlinePage()
        }
      })()
    )
    return
  }

  // decision === "cache": allowlisted public static assets.
  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const cached = await cache.match(request)
      if (cached) return cached
      const response = await fetch(request)
      if (response.ok && response.type === "basic") cache.put(request, response.clone())
      return response
    })
  )
})

/* ---------- Web Push ---------- */

self.addEventListener("push", (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = {}
  }
  // The server only sends generic texts; defaults keep the notification generic too.
  const title = typeof data.title === "string" && data.title ? data.title.slice(0, 80) : "PS Admin"
  const body = typeof data.body === "string" && data.body ? data.body.slice(0, 180) : "Un élément nécessite votre attention."
  const tag = typeof data.tag === "string" ? data.tag.slice(0, 40) : "ps-admin"
  const url = safeAdminUrl(data.url)
  event.waitUntil(
    (async () => {
      if (typeof data.badge === "number" && self.navigator && "setAppBadge" in self.navigator) {
        await (data.badge > 0 ? self.navigator.setAppBadge(data.badge) : self.navigator.clearAppBadge()).catch(() => undefined)
      }
      await self.registration.showNotification(title, {
        body,
        tag,
        renotify: Boolean(data.renotify),
        icon: "/admin/icons/icon-192.png",
        badge: "/admin/icons/badge-96.png",
        lang: "fr",
        data: { url },
      })
    })()
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const target = safeAdminUrl(event.notification.data && event.notification.data.url)
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      for (const client of windows) {
        const url = new URL(client.url)
        if (isInScope(url) && "focus" in client) {
          await client.focus()
          // Full navigation: the server checks the session again (login if expired).
          if ("navigate" in client) return client.navigate(target).catch(() => undefined)
          return undefined
        }
      }
      return self.clients.openWindow(target)
    })()
  )
})

self.addEventListener("pushsubscriptionchange", (event) => {
  // The admin re-syncs its subscription with the server at the next opening
  // (PushSettings / PwaRuntime). Here we only try to renew it with the same options.
  const options = event.oldSubscription && event.oldSubscription.options
  if (!options) return
  event.waitUntil(self.registration.pushManager.subscribe(options).catch(() => undefined))
})

// Unit tests load this file in a sandbox and read these helpers.
if (typeof self.__PS_ADMIN_SW_TEST__ === "object") Object.assign(self.__PS_ADMIN_SW_TEST__, { classify, safeAdminUrl, isCacheable, offlinePage, VERSION, CACHE_PREFIX, STATIC_CACHE })
