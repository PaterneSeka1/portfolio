import { expect, test, type Page } from "@playwright/test"

/**
 * V3 orchestrated route transitions (TransitionProvider) and the command
 * palette. Checks the real sequence (cover → route → reveal), the guards
 * (native behaviours kept, nothing left covering the page) and accessibility.
 */

const phase = (page: Page) => page.evaluate(() => document.documentElement.dataset.transitionPhase ?? "idle")

/** Records phase / pathname pairs on every animation frame for `ms`. */
async function recordTimeline(page: Page, ms = 3500) {
  await page.evaluate((duration) => {
    const w = window as unknown as { __timeline: string[] }
    w.__timeline = []
    const start = performance.now()
    const tick = () => {
      const entry = `${document.documentElement.dataset.transitionPhase ?? "idle"}|${location.pathname}`
      if (w.__timeline.at(-1) !== entry) w.__timeline.push(entry)
      if (performance.now() - start < duration) requestAnimationFrame(tick)
    }
    tick()
  }, ms)
}
const timeline = (page: Page) => page.evaluate(() => (window as unknown as { __timeline: string[] }).__timeline)

async function settled(page: Page) {
  await expect.poll(() => phase(page), { timeout: 12_000 }).toBe("idle")
  await expect(page.locator(".pm-route")).toBeHidden()
}

const collectErrors = (page: Page) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(String(error)))
  return errors
}

test.describe("orchestrated route transitions", () => {
  test("the route changes only once the page is covered, then the overlay lifts", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop navigation bar")
    const errors = collectErrors(page)
    await page.goto("/")
    await recordTimeline(page)
    await page.locator('header a[href="/about"]').click()
    await expect(page).toHaveURL(/\/about$/)
    await settled(page)
    const steps = await timeline(page)
    // Old page covered first, new route committed while covered, revealed after.
    expect(steps[0]).toBe("idle|/")
    expect(steps).toContain("cover|/")
    expect(steps).toContain("navigating|/about")
    expect(steps).toContain("reveal|/about")
    expect(steps.indexOf("cover|/")).toBeLessThan(steps.indexOf("navigating|/about"))
    expect(steps.at(-1)).toBe("idle|/about")
    // The curtain shows the destination title while covering.
    await expect(page.locator("main h1")).toBeVisible()
    expect(errors).toEqual([])
  })

  test("the transition is chosen by the pair of pages, never at random", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop navigation bar")
    await page.goto("/")
    const variantOf = async (href: string) => {
      const variant = page.waitForFunction(() => document.documentElement.dataset.transitionVariant, null, { timeout: 5000 })
      await page.locator(`header a[href="${href}"]`).first().click()
      const value = await (await variant).jsonValue()
      await settled(page)
      return value
    }
    expect(await variantOf("/work")).toBe("curtain")
    expect(await variantOf("/")).toBe("logo")
    expect(await variantOf("/contact")).toBe("circle")
  })

  test("scroll starts at the top of the new page and focus follows keyboard navigation", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard navigation")
    await page.goto("/about")
    await page.evaluate(() => window.scrollTo(0, 1200))
    await page.locator('header a[href="/expertise"]').focus()
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/\/expertise$/)
    await settled(page)
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBeLessThan(5)
    await expect(page.locator("#main")).toBeFocused()
  })

  test("back and forward stay native and never leave the overlay up", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop navigation bar")
    await page.goto("/")
    await page.locator('header a[href="/work"]').click()
    await expect(page).toHaveURL(/\/work$/)
    await settled(page)
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
    await settled(page)
    await page.goForward()
    await expect(page).toHaveURL(/\/work$/)
    await settled(page)
  })

  test("fast successive navigations end on the last destination, uncovered", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop navigation bar")
    const errors = collectErrors(page)
    await page.goto("/")
    await page.locator('header a[href="/work"]').click()
    // Keyboard / scripted activations while covered: queued, latest wins.
    for (const href of ["/expertise", "/contact", "/about"]) {
      await page.waitForTimeout(120)
      await page.evaluate((h) => (document.querySelector(`header a[href="${h}"]`) as HTMLAnchorElement).click(), href)
    }
    await expect(page).toHaveURL(/\/about$/, { timeout: 15_000 })
    await settled(page)
    await expect(page.locator("main h1")).toBeVisible()
    expect(errors).toEqual([])
  })

  test("native behaviours are kept: modified clicks, external links, same-page anchors", async ({ page, context, isMobile }) => {
    test.skip(isMobile, "modifier keys")
    await page.goto("/")
    // Ctrl / ⌘ + click opens a new tab and does not animate this one.
    const popup = context.waitForEvent("page")
    await page.locator('header a[href="/work"]').click({ modifiers: [process.platform === "darwin" ? "Meta" : "Control"] })
    const tab = await popup
    await tab.close()
    expect(await phase(page)).toBe("idle")
    await expect(page).toHaveURL(/\/$/)
    // External links are never intercepted.
    const external = page.locator('a[href^="http"]:not([href*="localhost"])').first()
    if (await external.count()) {
      const href = await external.getAttribute("href")
      await external.evaluate((node) => node.addEventListener("click", (event) => event.preventDefault(), { once: true }))
      await external.click()
      expect(await phase(page)).toBe("idle")
      expect(href).toBeTruthy()
    }
    // Same-page anchor: native jump, no overlay.
    await page.locator('a[href="#main"]').focus()
    await page.keyboard.press("Enter")
    expect(await phase(page)).toBe("idle")
  })

  test("an unknown route reveals the not-found page instead of staying covered", async ({ page, isMobile }) => {
    test.skip(isMobile, "scripted link")
    await page.goto("/")
    await page.evaluate(() => {
      const link = document.createElement("a")
      link.href = "/this-page-does-not-exist"
      link.textContent = "missing"
      document.querySelector("main")?.append(link)
      link.click()
    })
    await expect(page).toHaveURL(/this-page-does-not-exist/)
    await settled(page)
    await expect(page.locator("main")).toBeVisible()
  })

  test("reduced motion: no overlay at all, plain navigation", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/")
    await recordTimeline(page, 2500)
    await page.evaluate(() => (document.querySelector('a[href="/work"]') as HTMLAnchorElement).click())
    await expect(page).toHaveURL(/\/work$/)
    await page.waitForTimeout(600)
    expect((await timeline(page)).every((step) => step.startsWith("idle|"))).toBe(true)
  })

  test("mobile menu links play the transition and close the menu", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile menu")
    await page.goto("/")
    await page.getByRole("button", { name: /menu/i }).click()
    await expect(page.locator("#mobile-menu")).toHaveAttribute("data-open", "")
    await recordTimeline(page)
    await page.locator('#mobile-menu a[href="/about"]').click()
    await expect(page).toHaveURL(/\/about$/)
    await settled(page)
    expect(await timeline(page)).toContain("cover|/")
    await expect(page.locator("#mobile-menu")).not.toHaveAttribute("data-open", "")
  })
})

test.describe("shared element: project visual → case study and back", () => {
  test("the clicked visual flies into the case study hero, and back to the list", async ({ page, isMobile }) => {
    test.skip(isMobile, "horizontal gallery is desktop only")
    const errors = collectErrors(page)
    await page.goto("/work")
    const card = page.locator("main a:has([data-shared])").first()
    await card.scrollIntoViewIfNeeded()
    await page.waitForTimeout(400)
    const href = await card.getAttribute("href")
    const flight = page.waitForSelector(".pm-shared-flight", { state: "attached", timeout: 5000 })
    await card.click({ force: true })
    await flight
    expect(await page.evaluate(() => document.documentElement.dataset.transitionVariant)).toBe("shared")
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    await settled(page)
    // The real hero is visible again and the clone is gone.
    await expect(page.locator(".pm-shared-flight")).toHaveCount(0)
    const hero = page.locator(".cs-hero-visual [data-shared]")
    await expect(hero).toBeVisible()
    expect(await hero.evaluate((node) => getComputedStyle(node).visibility)).toBe("visible")

    // Back link carries the hero visual (data-transition-source).
    await page.locator("main a[data-transition-source]").click()
    await expect(page).toHaveURL(/\/work$/)
    await settled(page)
    await expect(page.locator(".pm-shared-flight")).toHaveCount(0)
    expect(errors).toEqual([])
  })
})

test.describe("command palette", () => {
  test("Ctrl + K opens it, typing filters, Enter navigates with the transition, Escape closes", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard shortcut")
    await page.goto("/")
    await page.keyboard.press("Control+k")
    const dialog = page.getByRole("dialog", { name: "Navigation rapide" })
    await expect(dialog).toBeVisible()
    const input = dialog.getByRole("combobox")
    await expect(input).toBeFocused()
    await input.fill("propos")
    await expect(dialog.getByRole("option")).toHaveCount(1)
    await expect(dialog.getByRole("option").first()).toHaveAttribute("aria-selected", "true")
    await page.keyboard.press("Enter")
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/\/about$/)
    await settled(page)

    await page.keyboard.press("Control+k")
    await expect(dialog).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
  })

  test("accents are ignored and projects are listed; the header button opens it too", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop header button")
    await page.goto("/work")
    await page.getByRole("button", { name: "Navigation rapide" }).click()
    const dialog = page.getByRole("dialog", { name: "Navigation rapide" })
    await expect(dialog).toBeVisible()
    await dialog.getByRole("combobox").fill("realisations")
    await expect(dialog.getByRole("option", { name: "Réalisations" })).toBeVisible()
    await dialog.getByRole("combobox").fill("")
    expect(await dialog.getByRole("option").count()).toBeGreaterThan(8)
    await page.keyboard.press("Escape")
  })
})
