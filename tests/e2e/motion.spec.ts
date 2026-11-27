import { expect, test, type Page } from "@playwright/test"

/** Opacity of the first element matching `selector`. */
const opacity = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((node) => Number(getComputedStyle(node).opacity))

test.describe("intro and hero", () => {
  test("first visit plays the intro, it ends by itself and never blocks clicks", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("html")).toHaveAttribute("data-intro", "full")
    const intro = page.locator(".pm-intro")
    expect(await intro.evaluate((node) => getComputedStyle(node).pointerEvents)).toBe("none")
    // Self-terminating curtain (~1.95 s), even if nothing else happens: fully clipped and transparent.
    await expect.poll(() => intro.evaluate((node) => getComputedStyle(node).opacity), { timeout: 4000 }).toBe("0")
    expect(await intro.evaluate((node) => getComputedStyle(node).clipPath)).toMatch(/100%\)$/)
    // The hero name is fully visible once the sequence is over.
    await page.waitForTimeout(1500)
    expect(await opacity(page, "#hero-title .pm-char")).toBeGreaterThan(0.95)
  })

  test("repeat visit in the same tab skips the intro", async ({ page }) => {
    await page.goto("/")
    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("data-intro", "short")
    expect(await page.locator(".pm-intro").evaluate((node) => getComputedStyle(node).display)).toBe("none")
  })

  test("hero keeps its accessible name once (no letter-by-letter reading)", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(/^Paterne SEKA/)
  })
})

test.describe("motion preference", () => {
  test("choosing Réduites reveals everything live, Auto restores motion", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("radio", { name: "Réduites" }).check()
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced")
    await expect(page.locator("html")).not.toHaveAttribute("data-motion-active", "")
    const hidden = await page.evaluate(
      () => Array.from(document.querySelectorAll("[data-reveal]")).filter((n) => !n.hasAttribute("data-revealed")).length,
    )
    expect(hidden).toBe(0)
    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced")
    await page.getByRole("radio", { name: "Auto" }).check()
    await expect(page.locator("html")).toHaveAttribute("data-motion-active", "")
  })

  test.describe("with the OS reduced-motion setting", () => {
    test.use({ reducedMotion: "reduce" })
    test("no intro, no hidden content, explicit full choice is honoured", async ({ page }) => {
      await page.goto("/")
      await expect(page.locator("html")).not.toHaveAttribute("data-motion-active", "")
      expect(await page.locator(".pm-intro").evaluate((node) => getComputedStyle(node).display)).toBe("none")
      expect(await opacity(page, "#hero-title .pm-char")).toBe(1)
      await page.getByRole("radio", { name: "Complètes" }).check()
      await expect(page.locator("html")).toHaveAttribute("data-motion-active", "")
    })
  })
})

test.describe("navigation", () => {
  test("desktop header hides on scroll down and returns on scroll up", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop behaviour")
    await page.goto("/work")
    await page.waitForLoadState("networkidle")
    await page.mouse.wheel(0, 600)
    await page.waitForTimeout(300)
    await page.mouse.wheel(0, 600)
    await expect(page.locator(".site-header")).toHaveAttribute("data-hidden", "")
    await page.mouse.wheel(0, -300)
    await expect(page.locator(".site-header")).not.toHaveAttribute("data-hidden", "")
  })

  test("mobile menu: background inert, scroll locked, link closes it", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile only")
    await page.goto("/")
    await page.getByRole("button", { name: /menu/i }).click()
    await expect(page.locator("#main")).toHaveAttribute("inert", "")
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden")
    await page.locator("#mobile-menu").getByRole("link", { name: /Expertise/ }).click()
    await expect(page).toHaveURL(/\/expertise$/)
    await expect(page.locator("#mobile-menu")).toBeHidden()
    await expect(page.locator("#main")).not.toHaveAttribute("inert", "")
  })

  test("rapid navigations never leave a page blank", async ({ page }) => {
    await page.goto("/")
    for (const path of ["/work", "/expertise", "/about", "/work"]) {
      await page.evaluate((href) => {
        const link = document.querySelector<HTMLAnchorElement>(`a[href="${href}"]`)
        link?.click()
      }, path)
      await page.waitForTimeout(150)
    }
    await expect(page).toHaveURL(/\/work$/)
    await page.waitForTimeout(2500)
    await expect(page.locator("h1").first()).toBeVisible()
    expect(await opacity(page, "h1")).toBeGreaterThan(0.95)
  })
})

test("no horizontal scroll at 320 px", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } })
  const page = await context.newPage()
  for (const path of ["/", "/work", "/work/rh-vedem", "/expertise", "/about", "/contact"]) {
    await page.goto(path)
    const scrollX = await page.evaluate(() => {
      window.scrollTo(400, 0)
      return window.scrollX
    })
    expect(scrollX, path).toBe(0)
  }
  await context.close()
})

test("infrastructure simulation: step by step, then replay", async ({ page }) => {
  await page.goto("/")
  const figure = page.locator("figure", { has: page.getByRole("button", { name: "Étape suivante" }) })
  await figure.scrollIntoViewIfNeeded()
  await figure.getByRole("button", { name: "Mise en production" }).click()
  await figure.getByRole("button", { name: "Étape suivante" }).click()
  await expect(figure).toContainText("Une modification est poussée sur le dépôt.")
  await expect(figure).toContainText("Étape 1 sur 5")
  await expect(figure).toContainText("Simulation pédagogique")
})

test("Motion Lab is available outside production and not indexed", async ({ page, request }) => {
  const response = await request.get("/motion-lab")
  // E2E_DEV=1 when testing `next dev`; `next start` is production: closed without MOTION_LAB + admin.
  if (process.env.E2E_DEV === "1") {
    expect(response.status()).toBe(200)
    await page.goto("/motion-lab")
    await expect(page.getByRole("heading", { name: "Motion Lab" })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
  } else {
    expect(response.status()).toBe(404)
  }
})

test("navigation indicator rests on the current page", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop navigation")
  for (const [path, label] of [["/work", "Réalisations"], ["/about", "À propos"], ["/", "Accueil"]] as const) {
    await page.goto(path)
    await page.waitForLoadState("networkidle")
    const link = page.locator(".nav-list a[aria-current='page']")
    await expect(link).toContainText(label)
    const labelBox = link.locator(".pm-roll")
    const [linkBox, listBox, x] = await Promise.all([
      labelBox.boundingBox(),
      page.locator(".nav-list").boundingBox(),
      page.locator(".nav-list").evaluate((list) => Number.parseFloat(list.style.getPropertyValue("--act-x"))),
    ])
    expect(Math.abs(listBox!.x + x - linkBox!.x), path).toBeLessThan(2)
  }
})
