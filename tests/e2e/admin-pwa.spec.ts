import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Browser, type Page } from "@playwright/test"
import { Client } from "pg"
import bcrypt from "bcryptjs"
import sharp from "sharp"
import "dotenv/config"

/**
 * PS Admin PWA, end to end, on a LOCAL database (never production).
 * Covers: PWA perimeter (public site untouched), manifest, Service Worker
 * (scope, cache policy, offline), authentication (session, logout, back
 * button, revocation), mobile navigation, responsive layout, phone uploads
 * and accessibility. A simulation does not replace a check on real devices
 * (docs/admin-pwa/ADMIN_PWA_REPORT.md).
 */
const LOCAL_DB = /@(127\.0\.0\.1|localhost):/.test(process.env.DATABASE_URL ?? "")
test.skip(!LOCAL_DB || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD, "Base locale et identifiants admin requis")

async function sql(text: string, values: unknown[] = []) {
  const client = new Client({ connectionString: process.env.DATABASE_URL })
  await client.connect()
  try {
    return await client.query(text, values)
  } finally {
    await client.end()
  }
}

async function login(page: Page, email = process.env.ADMIN_EMAIL!, password = process.env.ADMIN_PASSWORD!, next = "/admin") {
  await page.goto(next === "/admin" ? "/admin/login" : next)
  await page.getByLabel("E-mail").fill(email)
  await page.locator("#password").fill(password)
  await page.getByRole("button", { name: "Se connecter" }).click()
  await page.waitForURL((url) => !url.pathname.startsWith("/admin/login"))
}

async function swReady(page: Page) {
  return page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) await new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true }))
    return registration.scope
  })
}

/* ------------------------------------------------------------------------ */
/* Perimeter: the public portfolio stays a classic website                  */
/* ------------------------------------------------------------------------ */

test.describe("périmètre PWA", () => {
  for (const path of ["/", "/work", "/about", "/contact", "/en"]) {
    test(`public ${path}: no admin manifest, no Service Worker, no install UI`, async ({ page }) => {
      await page.goto(path)
      await page.waitForLoadState("networkidle")
      const manifests = await page.locator('link[rel="manifest"]').evaluateAll((links) => links.map((l) => l.getAttribute("href")))
      expect(manifests.every((href) => !href?.includes("/admin"))).toBe(true)
      expect(await page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length))).toBe(0)
      expect(await page.locator('script[src*="/admin/"], link[href*="/admin/"]').count()).toBe(0)
      await expect(page.getByText("Installer l'application")).toHaveCount(0)
    })
  }

  test("public manifest stays a website manifest (display: browser)", async ({ request }) => {
    const manifest = await (await request.get("/manifest.webmanifest")).json()
    expect(manifest.display).toBe("browser")
    expect(manifest.scope ?? "/").not.toBe("/admin")
  })
})

/* ------------------------------------------------------------------------ */
/* Manifest and Service Worker                                              */
/* ------------------------------------------------------------------------ */

test.describe("manifest et Service Worker", () => {
  test("admin manifest: valid, stable id, scope /admin, icons served", async ({ request }) => {
    const response = await request.get("/admin/manifest.webmanifest")
    expect(response.status()).toBe(200)
    expect(response.headers()["content-type"]).toContain("application/manifest+json")
    const manifest = await response.json()
    expect(manifest).toMatchObject({ id: "/admin", scope: "/admin", start_url: "/admin", display: "standalone", short_name: "PS Admin", name: "Paterne SEKA — Administration" })
    for (const icon of manifest.icons) {
      const file = await request.get(icon.src)
      expect(file.status(), icon.src).toBe(200)
      expect(file.headers()["content-type"]).toBe("image/png")
    }
  })

  test("login page is part of the PWA: admin manifest, apple icon, viewport-fit, zoom allowed", async ({ page }) => {
    await page.goto("/admin/login")
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/admin/manifest.webmanifest")
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/admin/icons/apple-touch-icon.png")
    const viewport = await page.locator('meta[name="viewport"]').getAttribute("content")
    expect(viewport).toContain("viewport-fit=cover")
    expect(viewport).not.toMatch(/user-scalable=no|maximum-scale=1(?!\d)/)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
  })

  test("worker headers: narrow allowed scope, never cached", async ({ request }) => {
    const response = await request.get("/admin/sw.js")
    expect(response.status()).toBe(200)
    expect(response.headers()["service-worker-allowed"]).toBe("/admin")
    expect(response.headers()["cache-control"]).toContain("no-cache")
    expect(response.headers()["content-type"]).toContain("javascript")
  })

  test("worker registered from the admin with scope /admin and controls the page", async ({ page }) => {
    await page.goto("/admin/login")
    expect(await swReady(page)).toMatch(/\/admin$/)
  })

  test("only allowlisted assets are cached; private pages never are", async ({ page }) => {
    await login(page)
    await swReady(page)
    for (const path of ["/admin/messages", "/admin/projets", "/admin/parametres"]) await page.goto(path, { waitUntil: "networkidle" })
    const cached = await page.evaluate(async () => {
      const urls: string[] = []
      for (const key of await caches.keys()) for (const request of await (await caches.open(key)).keys()) urls.push(`${key} ${new URL(request.url).pathname}`)
      return urls
    })
    expect(cached.length).toBeGreaterThan(0)
    for (const entry of cached) expect(entry, entry).toMatch(/^ps-admin-static-\S+ \/admin\/(icons\/[a-z0-9-]+\.png|manifest\.webmanifest)$/)
  })

  test("offline: generic screen without private data, back online with « Réessayer »", async ({ page, context }) => {
    await login(page)
    await swReady(page)
    await page.goto("/admin/messages", { waitUntil: "networkidle" })
    await context.setOffline(true)
    await page.goto("/admin/messages").catch(() => undefined)
    await expect(page.getByRole("heading", { name: "Vous êtes hors connexion" })).toBeVisible()
    const text = await page.locator("body").innerText()
    expect(text).not.toMatch(/@|Test PWA|Messages non lus/)
    await context.setOffline(false)
    await page.getByRole("button", { name: "Réessayer" }).click()
    await expect(page.getByRole("heading", { name: "Messages", level: 1 })).toBeVisible()
  })
})

/* ------------------------------------------------------------------------ */
/* Authentication                                                           */
/* ------------------------------------------------------------------------ */

test.describe("authentification", () => {
  test("wrong password: generic error, no session", async ({ page, context }) => {
    await page.goto("/admin/login")
    await page.getByLabel("E-mail").fill(process.env.ADMIN_EMAIL!)
    await page.locator("#password").fill("mauvais-mot-de-passe")
    await page.getByRole("button", { name: "Se connecter" }).click()
    await expect(page.getByRole("alert").filter({ hasText: "E-mail ou mot de passe incorrect." })).toBeVisible()
    expect((await context.cookies()).some((c) => c.name === "portfolio_session")).toBe(false)
  })

  test("direct access to a private route → login → back to that route; 12 h session by default", async ({ page, context }) => {
    await page.goto("/admin/messages")
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fmessages/)
    await page.getByLabel("E-mail").fill(process.env.ADMIN_EMAIL!)
    await page.locator("#password").fill(process.env.ADMIN_PASSWORD!)
    await page.getByRole("button", { name: "Se connecter" }).click()
    await expect(page).toHaveURL(/\/admin\/messages$/)
    const cookie = (await context.cookies()).find((c) => c.name === "portfolio_session")!
    expect(cookie.httpOnly).toBe(true)
    expect(cookie.sameSite).toBe("Lax")
    const hours = (cookie.expires - Date.now() / 1000) / 3600
    expect(hours).toBeGreaterThan(11.5)
    expect(hours).toBeLessThan(12.5)
  })

  test("open redirect refused after login", async ({ page }) => {
    await page.goto("/admin/login?next=https://evil.example/admin")
    await page.getByLabel("E-mail").fill(process.env.ADMIN_EMAIL!)
    await page.locator("#password").fill(process.env.ADMIN_PASSWORD!)
    await page.getByRole("button", { name: "Se connecter" }).click()
    await expect(page).toHaveURL(/\/admin$/)
  })

  test("notification destination: opening an admin URL with an expired session asks for the login first", async ({ page }) => {
    await page.goto("/admin/projets?vue=detectes")
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fprojets%3Fvue%3Ddetectes/)
  })

  test("logout: full navigation to the login, cookie removed, back button shows no private page", async ({ page, context }) => {
    await login(page)
    await page.goto("/admin/messages", { waitUntil: "networkidle" })
    await page.goto("/admin/parametres", { waitUntil: "networkidle" })
    await page.locator("#account").scrollIntoViewIfNeeded()
    await page.getByRole("button", { name: "Se déconnecter" }).last().click()
    await expect(page).toHaveURL(/\/admin\/login\?logout=1/)
    expect((await context.cookies()).some((c) => c.name === "portfolio_session")).toBe(false)
    await page.goBack()
    await page.waitForLoadState("networkidle")
    await expect(page).toHaveURL(/\/admin\/login/)
    await expect(page.getByRole("heading", { name: "Paramètres" })).toHaveCount(0)
  })

  test("logout route refuses a cross-site POST", async ({ request }) => {
    const response = await request.post("/admin/deconnexion", { headers: { Origin: "https://evil.example" }, maxRedirects: 0 })
    expect(response.status()).toBe(403)
  })

  test("« Déconnecter tous les appareils » ends the sessions of every device of the account", async ({ browser }) => {
    // Dedicated account: revocation is per user and must not disturb the other tests.
    const email = `pwa-revoke-${Date.now()}@example.com`
    const password = "pwa-revoke-password-2026"
    await sql(`INSERT INTO "User" (id, email, "passwordHash", "updatedAt") VALUES ($1, $2, $3, now())`, [`pwarevoke${Date.now()}`, email, await bcrypt.hash(password, 10)])
    try {
      const [a, b] = await Promise.all([browser.newContext(), browser.newContext()])
      const [phone, laptop] = await Promise.all([a.newPage(), b.newPage()])
      await login(phone, email, password)
      await login(laptop, email, password)
      await laptop.goto("/admin/parametres")
      await laptop.getByRole("button", { name: "Déconnecter tous les appareils" }).click()
      await laptop.getByRole("button", { name: "Tout déconnecter" }).click()
      await expect(laptop).toHaveURL(/\/admin\/login\?revoked=1/)
      // The other device still holds a validly signed cookie: refused server side.
      await phone.goto("/admin/messages")
      await expect(phone).toHaveURL(/\/admin\/login\?expired=1/)
      expect((await a.cookies()).some((c) => c.name === "portfolio_session")).toBe(false)
      await Promise.all([a.close(), b.close()])
    } finally {
      await sql(`DELETE FROM "User" WHERE email = $1`, [email])
    }
  })
})

/* ------------------------------------------------------------------------ */
/* Mobile navigation and responsive layout                                  */
/* ------------------------------------------------------------------------ */

async function mobilePage(browser: Browser, width = 390, height = 844) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  const page = await context.newPage()
  await login(page)
  return { context, page }
}

test.describe("navigation mobile", () => {
  test.skip(({ isMobile }) => isMobile, "Contextes mobiles créés explicitement (une seule exécution).")

  test("bottom navigation, « Plus » sheet (Escape, navigation), active state", async ({ browser }) => {
    const { context, page } = await mobilePage(browser)
    const nav = page.getByRole("navigation", { name: "Navigation principale" })
    await expect(nav).toBeVisible()
    await expect(page.locator("aside")).toBeHidden()
    await nav.getByRole("link", { name: /Messages/ }).click()
    await expect(page).toHaveURL(/\/admin\/messages/)
    await expect(nav.getByRole("link", { name: /Messages/ })).toHaveAttribute("aria-current", "page")
    await nav.getByRole("button", { name: "Plus" }).click()
    const sheet = page.getByRole("dialog", { name: "Plus" })
    await expect(sheet).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(sheet).toBeHidden()
    await nav.getByRole("button", { name: "Plus" }).click()
    await sheet.getByRole("link", { name: "Technologies" }).click()
    await expect(page).toHaveURL(/\/admin\/competences/)
    await expect(sheet).toBeHidden()
    await expect(nav.getByRole("button", { name: "Plus" })).toHaveAttribute("aria-current", "page")
    await context.close()
  })

  test("the editor replaces the bottom bar by its action bar, at the bottom of the screen", async ({ browser }) => {
    const { context, page } = await mobilePage(browser)
    await page.goto("/admin/projets/nouveau", { waitUntil: "networkidle" })
    await expect(page.getByRole("navigation", { name: "Navigation principale" })).toHaveCount(0)
    const bar = await page.locator(".admin-actionbar").boundingBox()
    expect(Math.round(bar!.y + bar!.height)).toBe(844)
    await context.close()
  })

  test("virtual keyboard: the bottom bar slides away while a field has the focus", async ({ browser }) => {
    const { context, page } = await mobilePage(browser)
    await page.goto("/admin/projets", { waitUntil: "networkidle" })
    await page.getByRole("searchbox").or(page.locator('input[type="search"]')).first().focus()
    await expect(page.locator("html")).toHaveAttribute("data-admin-kbd", "")
    await page.locator("h1").first().click()
    await expect(page.locator("html")).not.toHaveAttribute("data-admin-kbd", "")
    await context.close()
  })

  test("install entry appears only when the browser offers installation", async ({ browser }) => {
    const { context, page } = await mobilePage(browser)
    await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("button", { name: "Plus" }).click()
    await expect(page.getByRole("button", { name: "Installer l'application" })).toHaveCount(0)
    await page.keyboard.press("Escape")
    await page.evaluate(() => {
      const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: async () => undefined, userChoice: Promise.resolve({ outcome: "dismissed" }) })
      window.dispatchEvent(event)
    })
    await expect(page.getByRole("complementary", { name: "Installer PS Admin" })).toBeVisible()
    await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("button", { name: "Plus" }).click()
    await expect(page.getByRole("button", { name: "Installer l'application" })).toBeVisible()
    await context.close()
  })

  const WIDTHS = [320, 360, 390, 430, 768, 1024, 1440]
  const PAGES = ["/admin", "/admin/projets", "/admin/medias", "/admin/messages", "/admin/parametres", "/admin/profil"]
  test("no horizontal overflow and nothing hidden under the bottom bar (320 → 1440 px, landscape)", async ({ browser }) => {
    test.setTimeout(180_000)
    const sizes = [...WIDTHS.map((width) => ({ width, height: 800 })), { width: 844, height: 390 }]
    for (const size of sizes) {
      const { context, page } = await mobilePage(browser, size.width, size.height)
      for (const path of PAGES) {
        await page.goto(path, { waitUntil: "networkidle" })
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        expect(overflow, `${path} @ ${size.width}×${size.height}`).toBeLessThanOrEqual(0)
        if (size.width < 1024) {
          // Scrolled to the very bottom, the last content ends above the bottom bar.
          const covered = await page.evaluate(() => {
            window.scrollTo(0, document.documentElement.scrollHeight)
            const nav = document.querySelector(".admin-bottom-nav")
            const content = document.querySelector("#admin-main > div")
            if (!nav || !content) return 0
            return Math.max(0, content.getBoundingClientRect().bottom - nav.getBoundingClientRect().top)
          })
          expect(covered, `${path} @ ${size.width}: content under the bar`).toBeLessThanOrEqual(2)
        }
      }
      await context.close()
    }
  })
})

/* ------------------------------------------------------------------------ */
/* Screenshots from a phone                                                 */
/* ------------------------------------------------------------------------ */

test.describe("captures depuis un téléphone", () => {
  test.skip(({ isMobile }) => isMobile, "Exécuté une fois.")
  const TITLE = "zzpwa-e2e captures"
  let projectId = ""

  test.beforeAll(async () => {
    projectId = `zzpwae2e${Date.now()}`
    await sql(
      `INSERT INTO "Project" (id, slug, title, summary, category, visibility, "ctaLabel", "ctaHref", status, "updatedAt") VALUES ($1, $2, $3, 'Projet temporaire des tests PWA.', 'website', 'public', 'Me contacter', '/contact', 'draft', now())`,
      [projectId, projectId, TITLE]
    )
  })
  test.afterAll(async () => {
    await sql(`DELETE FROM "Project" WHERE id = $1`, [projectId])
  })

  test("a heavy camera photo (> 4 MB) is prepared on the device and confirmed by the server", async ({ browser }) => {
    test.setTimeout(90_000)
    const width = 3000
    const height = 4000
    const noise = Buffer.alloc(width * height * 3)
    for (let i = 0; i < noise.length; i += 1) noise[i] = (i * 2654435761) >>> 24
    const photo = await sharp(noise, { raw: { width, height, channels: 3 } }).jpeg({ quality: 100 }).toBuffer()
    expect(photo.length).toBeGreaterThan(4 * 1024 * 1024)

    const { context, page } = await mobilePage(browser)
    await page.goto(`/admin/projets/${projectId}`, { waitUntil: "networkidle" })
    await page.locator('#media-section input[type="file"][multiple]').setInputFiles({ name: "IMG_0001.jpg", mimeType: "image/jpeg", buffer: photo })
    await expect(page.getByText("Capture ajoutée. Vérifiez son texte alternatif.")).toBeVisible({ timeout: 60_000 })
    const rows = await sql(`SELECT count(*)::int AS n FROM "ProjectImage" WHERE "projectId" = $1`, [projectId])
    expect(rows.rows[0].n).toBe(1)
    await context.close()
  })
})

/* ------------------------------------------------------------------------ */
/* Accessibility                                                            */
/* ------------------------------------------------------------------------ */

test.describe("accessibilité", () => {
  for (const path of ["/admin/login", "/admin", "/admin/parametres", "/admin/projets"]) {
    test(`axe: ${path}`, async ({ page }) => {
      if (path !== "/admin/login") await login(page)
      await page.goto(path, { waitUntil: "networkidle" })
      await page.waitForTimeout(800)
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
      const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
      const summary = serious.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(" ")}`)
      expect(summary, summary.join("\n")).toEqual([])
    })
  }
})
