import { expect, test, type Page } from "@playwright/test"

const ROUTES = ["/", "/work", "/work/rh-vedem", "/expertise", "/about", "/contact", "/legal", "/privacy"]

/** Collects console errors and uncaught exceptions of a page. */
function trackErrors(page: Page) {
  const errors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })
  page.on("pageerror", (error) => errors.push(String(error)))
  return errors
}

/** Elements still hidden by a reveal animation (opacity close to 0). */
async function hiddenRevealCount(page: Page) {
  return page.evaluate(() => {
    const nodes = document.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-children] > *, [data-split]")
    return Array.from(nodes).filter((node) => Number(getComputedStyle(node).opacity) < 0.05).length
  })
}

for (const locale of ["fr", "en"] as const) {
  for (const route of ROUTES) {
    const url = locale === "fr" ? route : `/en${route === "/" ? "" : route}`
    test(`${url} renders server content without errors`, async ({ page }) => {
      const errors = trackErrors(page)
      const response = await page.goto(url)
      expect(response?.status()).toBe(200)
      await expect(page.locator("html")).toHaveAttribute("lang", locale)
      await expect(page.locator("h1").first()).toBeVisible()
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)
      await page.waitForLoadState("networkidle")
      expect(errors, errors.join("\n")).toEqual([])
    })
  }
}

test("server HTML already contains the main content (SSR)", async ({ request }) => {
  const html = await (await request.get("/")).text()
  expect(html).toContain("Paterne SEKA")
  expect(html).toContain('application/ld+json')
  expect(html).toMatch(/hreflang="en"/i)
})

test("sitemap and robots are served", async ({ request }) => {
  expect((await request.get("/sitemap.xml")).status()).toBe(200)
  expect((await request.get("/robots.txt")).status()).toBe(200)
})

test("legacy URLs still redirect", async ({ request }) => {
  const response = await request.get("/projets", { maxRedirects: 0 })
  expect(response.status()).toBe(308)
  expect(response.headers().location).toContain("/work")
})

test("nothing stays hidden after a fast jump to the bottom", async ({ page }) => {
  await page.goto("/")
  await page.waitForLoadState("networkidle")
  await page.keyboard.press("End")
  await page.waitForTimeout(2500)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
  await page.waitForTimeout(400)
  // Everything crossed during the jump must be visible (nothing invisible forever).
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }))
  await page.waitForTimeout(2500)
  const stillHidden = await page.evaluate(() => {
    const nodes = document.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-children] > *")
    return Array.from(nodes).filter((node) => {
      const rect = node.getBoundingClientRect()
      return rect.bottom < window.innerHeight && Number(getComputedStyle(node).opacity) < 0.05
    }).length
  })
  expect(stillHidden).toBe(0)
})

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" })
  test("every reveal is visible immediately", async ({ page }) => {
    for (const route of ["/", "/about", "/work"]) {
      await page.goto(route)
      await page.waitForLoadState("networkidle")
      expect(await hiddenRevealCount(page)).toBe(0)
    }
  })
})

test("client navigation, back and forward keep the right page", async ({ page, isMobile }) => {
  await page.goto("/")
  if (isMobile) await page.getByRole("button", { name: /menu/i }).click()
  await page.locator("header, #mobile-menu").getByRole("link", { name: /^Réalisations/ }).locator("visible=true").first().click()
  await expect(page).toHaveURL(/\/work$/)
  await expect(page.locator("h1").first()).toBeVisible()
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await page.goForward()
  await expect(page).toHaveURL(/\/work$/)
})

test("language switch keeps the current page", async ({ page, isMobile }) => {
  await page.goto("/work")
  if (isMobile) await page.getByRole("button", { name: /menu/i }).click()
  await page.locator('a[hreflang="en"]:visible').first().click()
  await expect(page).toHaveURL(/\/en\/work$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
})

test("anchor to the experience section", async ({ page }) => {
  await page.goto("/about#experience")
  await expect(page.locator("#experience")).toBeInViewport()
})

test.describe("mobile menu", () => {
  test.skip(({ isMobile }) => !isMobile, "mobile only")
  test("opens, closes with Escape and restores focus", async ({ page }) => {
    await page.goto("/")
    const toggle = page.getByRole("button", { name: /menu/i })
    await toggle.click()
    await expect(page.locator("#mobile-menu")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.locator("#mobile-menu")).toBeHidden()
    await expect(toggle).toBeFocused()
  })
})

test("keyboard: skip link reaches the main content", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard flow checked on desktop")
  await page.goto("/")
  await page.keyboard.press("Tab")
  const skip = page.getByRole("link", { name: /contenu/i })
  await expect(skip).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.locator("#main")).toBeFocused()
})

test("contact form shows validation errors", async ({ page }) => {
  await page.goto("/contact")
  await page.getByRole("button", { name: /envoyer/i }).click()
  await expect(page.getByRole("alert").first()).toBeVisible()
})
