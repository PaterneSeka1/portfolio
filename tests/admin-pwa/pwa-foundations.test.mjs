import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, existsSync } from "node:fs"
import vm from "node:vm"
import path from "node:path"
import sharp from "sharp"
import { adminManifest, isAdminPath, PWA_SCOPE, PWA_SW_URL, PWA_APPLE_ICON, PWA_BADGE_ICON } from "../../lib/pwa/config.js"

const root = path.resolve(import.meta.dirname, "../..")
const publicFile = (url) => path.join(root, "public", url)

/* ---------- Manifest ---------- */

test("manifest: stable id, scope and start URL limited to /admin", () => {
  const manifest = adminManifest()
  assert.equal(manifest.id, "/admin")
  assert.equal(manifest.scope, "/admin")
  assert.equal(manifest.start_url, "/admin")
  assert.ok(manifest.start_url.startsWith(manifest.scope), "start_url must be inside the scope")
  assert.equal(manifest.display, "standalone")
  assert.equal(manifest.short_name, "PS Admin")
  assert.equal(manifest.name, "Paterne SEKA — Administration")
  assert.equal(manifest.lang, "fr")
  assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i)
  assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i)
})

test("manifest: every shortcut stays inside the scope", () => {
  for (const shortcut of adminManifest().shortcuts) assert.ok(isAdminPath(shortcut.url), shortcut.url)
})

test("manifest: icons exist with the declared dimensions (any + maskable, 192 and 512)", async () => {
  const icons = adminManifest().icons
  for (const size of ["192x192", "512x512"]) {
    assert.ok(icons.some((icon) => icon.sizes === size && icon.purpose === "any"), `any ${size}`)
    assert.ok(icons.some((icon) => icon.sizes === size && icon.purpose === "maskable"), `maskable ${size}`)
  }
  const files = [...icons, ...adminManifest().shortcuts.flatMap((s) => s.icons)]
  for (const icon of files) {
    const file = publicFile(icon.src)
    assert.ok(existsSync(file), icon.src)
    const meta = await sharp(file).metadata()
    assert.equal(`${meta.width}x${meta.height}`, icon.sizes, icon.src)
    assert.equal(meta.format, "png")
  }
})

test("icons: maskable is full bleed, apple-touch-icon opaque, badge transparent", async () => {
  const corner = async (file) => {
    const { data, info } = await sharp(publicFile(file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    return { alpha: data[3], channels: info.channels }
  }
  assert.equal((await corner("/admin/icons/maskable-512.png")).alpha, 255, "maskable: no transparent corner")
  assert.equal((await corner(PWA_APPLE_ICON)).alpha, 255, "apple-touch-icon: opaque")
  assert.equal((await corner("/admin/icons/icon-512.png")).alpha, 0, "any: rounded tile, transparent corners")
  assert.equal((await corner(PWA_BADGE_ICON)).alpha, 0, "badge: glyph on transparent")
})

test("scope helper: admin paths only", () => {
  assert.equal(PWA_SCOPE, "/admin")
  for (const p of ["/admin", "/admin/", "/admin/login", "/admin/projets/abc"]) assert.ok(isAdminPath(p), p)
  for (const p of ["/", "/work", "/en/admin", "/administration", "/adminx", "/api/admin"]) assert.ok(!isAdminPath(p), p)
})

test("public layout never references the admin manifest or Service Worker", () => {
  const publicLayout = readFileSync(path.join(root, "app/[locale]/layout.jsx"), "utf8")
  assert.doesNotMatch(publicLayout, /manifest\.webmanifest|sw\.js|serviceWorker|_pwa|lib\/pwa/)
  const adminLayout = readFileSync(path.join(root, "app/admin/layout.jsx"), "utf8")
  assert.match(adminLayout, /PWA_MANIFEST_URL/)
  // The public manifest stays a plain website manifest (not an installable app).
  const publicManifest = readFileSync(path.join(root, "app/manifest.js"), "utf8")
  assert.match(publicManifest, /display: "browser"/)
})

/* ---------- Service Worker ---------- */

function loadWorker(origin = "https://paterneseka.com") {
  const listeners = {}
  const deleted = []
  const store = new Map()
  const exported = {}
  const self = {
    location: { origin },
    __PS_ADMIN_SW_TEST__: exported,
    addEventListener: (type, fn) => (listeners[type] = fn),
    registration: { navigationPreload: { enable: async () => {} }, showNotification: async () => {} },
    clients: { claim: async () => {}, matchAll: async () => [], openWindow: async () => {} },
    skipWaiting: () => {},
  }
  const caches = {
    keys: async () => ["ps-admin-static-old", "ps-admin-runtime-x", "other-app-cache", "workbox-precache", ...store.keys()],
    delete: async (key) => deleted.push(key),
    open: async (key) => {
      store.set(key, true)
      return { addAll: async () => {}, match: async () => undefined, put: async () => {} }
    },
  }
  const source = readFileSync(publicFile(PWA_SW_URL), "utf8")
  vm.runInNewContext(source, { self, caches, URL, Response, fetch: async () => new Response("net"), console })
  return { listeners, exported, deleted }
}

const req = (url, { method = "GET", mode = "cors", headers = {} } = {}) => ({ method, mode, url: new URL(url, "https://paterneseka.com"), headers: new Headers(headers) })

test("sw: navigations inside /admin are network only (with offline fallback), public ones are ignored", () => {
  const { classify } = loadWorker().exported
  assert.equal(classify(req("/admin", { mode: "navigate" })), "navigate")
  assert.equal(classify(req("/admin/messages/abc", { mode: "navigate" })), "navigate")
  for (const url of ["/", "/work/rh-vedem", "/en/about", "/administration"]) assert.equal(classify(req(url, { mode: "navigate" })), "ignore", url)
})

test("sw: Server Actions, RSC payloads, APIs, private media and uploads are never handled", () => {
  const { classify } = loadWorker().exported
  assert.equal(classify(req("/admin/projets/1", { method: "POST", headers: { "Next-Action": "abc" } })), "ignore")
  assert.equal(classify(req("/admin/projets?_rsc=1", { headers: { RSC: "1" } })), "ignore")
  assert.equal(classify(req("/admin", { headers: { "Next-Router-Prefetch": "1", RSC: "1" } })), "ignore")
  for (const url of ["/api/media/project/abc/token", "/api/contact", "/_next/image?url=x", "/_next/static/chunks/a.js", "/admin/messages", "/uploads/a.png"]) {
    assert.equal(classify(req(url)), "ignore", url)
  }
  assert.equal(classify(req("https://storage.example.com/uploads/a.png")), "ignore")
  assert.equal(classify(req("/admin/icons/icon-192.png", { method: "POST" })), "ignore")
})

test("sw: only the explicit allowlist (icons, manifest) may be cached", () => {
  const { classify, isCacheable } = loadWorker().exported
  assert.equal(classify(req("/admin/icons/icon-192.png")), "cache")
  assert.equal(classify(req("/admin/manifest.webmanifest")), "cache")
  assert.equal(isCacheable(new URL("https://paterneseka.com/admin/icons/../messages")), false)
  assert.equal(isCacheable(new URL("https://evil.example/admin/icons/icon-192.png")), false)
})

test("sw: offline page is generic, uncached, and contains no private data", async () => {
  const { offlinePage } = loadWorker().exported
  const response = offlinePage()
  assert.equal(response.status, 503)
  assert.equal(response.headers.get("Cache-Control"), "no-store")
  const html = await response.text()
  assert.match(html, /hors connexion/i)
  assert.match(html, /Réessayer/)
  assert.doesNotMatch(html, /[\w.-]+@[\w-]+\.[a-z]{2,}|token|cookie|localStorage/i)
})

test("sw: notification destinations are restricted to /admin on the same origin", () => {
  const { safeAdminUrl } = loadWorker().exported
  assert.equal(safeAdminUrl("/admin/messages"), "/admin/messages")
  assert.equal(safeAdminUrl("/admin/projets?vue=detectes"), "/admin/projets?vue=detectes")
  for (const bad of ["https://evil.example/admin", "//evil.example/admin", "/work/x", "javascript:alert(1)", "/administration", "", null]) {
    assert.equal(safeAdminUrl(bad), "/admin", String(bad))
  }
})

test("sw: activation removes old PS Admin caches only", async () => {
  const { listeners, deleted, exported } = loadWorker()
  let done
  listeners.activate({ waitUntil: (p) => (done = p) })
  await done
  assert.ok(deleted.includes("ps-admin-static-old"))
  assert.ok(deleted.includes("ps-admin-runtime-x"))
  assert.ok(!deleted.includes("other-app-cache"))
  assert.ok(!deleted.includes("workbox-precache"))
  assert.ok(!deleted.includes(exported.STATIC_CACHE))
})

test("sw: never skips waiting on its own (update is user-confirmed)", () => {
  const source = readFileSync(publicFile(PWA_SW_URL), "utf8")
  const installBlock = source.slice(source.indexOf('addEventListener("install"'), source.indexOf('addEventListener("activate"'))
  assert.doesNotMatch(installBlock, /skipWaiting\(\)/)
})
