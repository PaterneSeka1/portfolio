import { expect, test, type Page } from "@playwright/test"

/**
 * V2 "showcase" scenes: checks real behaviour (positions, opacities, scroll
 * progress), not only the presence of classes. See docs/motion/V2_VISUAL_TEST_REPORT.md.
 */

const scrollToFraction = async (page: Page, selector: string, fraction: number) => {
  await page.evaluate(
    ([sel, f]) => {
      const el = document.querySelector(sel as string) as HTMLElement
      const top = el.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * (f as number), behavior: "instant" })
    },
    [selector, fraction] as const,
  )
}

const seqProgress = (page: Page) =>
  page.locator(".hero-seq").evaluate((node) => Number((node as HTMLElement).style.getPropertyValue("--seq-progress") || 0))

test.describe("showcase profile and graphics tier", () => {
  test("public pages run the showcase profile with a measured tier", async ({ page, isMobile }) => {
    await page.goto("/")
    await expect(page.locator("[data-motion-profile]").first()).toHaveAttribute("data-motion-profile", "showcase")
    await expect(page.locator("html")).toHaveAttribute("data-motion-quality", /^(high|balanced|lightweight)$/)
    if (isMobile) await expect(page.locator("html")).not.toHaveAttribute("data-pin", "")
    else await expect(page.locator("html")).toHaveAttribute("data-pin", "")
  })

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" })
    test("no pin, no tier, every scene static and visible", async ({ page }) => {
      await page.goto("/")
      const html = page.locator("html")
      await expect(html).not.toHaveAttribute("data-pin", "")
      await expect(html).not.toHaveAttribute("data-motion-quality", /.+/)
      await expect(page.locator(".hero-stage-figure")).toBeVisible()
      expect(await page.locator(".hero-stage-figure").evaluate((n) => Number(getComputedStyle(n).opacity))).toBe(1)
      expect(await page.locator("[data-stack-item]").first().evaluate((n) => getComputedStyle(n).position)).toBe("static")
      expect(await page.locator(".pm-shader-canvas").count()).toBe(0)
      await expect(page.locator(".pm-fill-word").first()).toHaveCSS("opacity", "1")
    })
  })
})

test.describe("pinned hero scene (desktop)", () => {
  test.beforeEach(({ isMobile }) => test.skip(isMobile, "pinned scenes are desktop only"))

  test("scroll scrubs the timeline both ways and changes the composition", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator(".hero-seq")).toHaveAttribute("data-seq-ready", "", { timeout: 15_000 })
    const figure = page.locator(".hero-stage-figure")
    expect(await figure.evaluate((n) => Number(getComputedStyle(n).opacity))).toBeLessThan(0.05)

    await scrollToFraction(page, ".hero-seq", 0.5)
    await expect.poll(() => seqProgress(page), { timeout: 4000 }).toBeGreaterThan(0.45)
    await expect.poll(() => figure.evaluate((n) => Number(getComputedStyle(n).opacity))).toBeGreaterThan(0.9)
    // The name has been taken apart: its first line moved left.
    const lineX = await page.locator(".hero-name .pm-line").first().evaluate((n) => n.getBoundingClientRect().left)
    expect(lineX).toBeLessThan(0)

    // Reverse: back to the identity state.
    await scrollToFraction(page, ".hero-seq", 0)
    await expect.poll(() => seqProgress(page), { timeout: 4000 }).toBeLessThan(0.05)
    await expect.poll(() => figure.evaluate((n) => Number(getComputedStyle(n).opacity))).toBeLessThan(0.05)
  })

  test("the scene never traps keyboard users: focusing a faded CTA scrolls back", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator(".hero-seq")).toHaveAttribute("data-seq-ready", "", { timeout: 15_000 })
    await scrollToFraction(page, ".hero-seq", 0.6)
    await expect.poll(() => seqProgress(page), { timeout: 4000 }).toBeGreaterThan(0.5)
    await page.locator(".hero-seq a[href$='/work']").first().focus()
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 4000 }).toBeLessThan(200)
  })

  test("the hero hands over to the next section (normal scroll resumes)", async ({ page }) => {
    await page.goto("/")
    await scrollToFraction(page, ".hero-seq", 1)
    await page.evaluate(() => window.scrollBy(0, window.innerHeight))
    await expect(page.locator("#featured-project")).toBeInViewport()
  })
})

test.describe("stacked cards, gallery, velocity", () => {
  test("stacked cards stick and the covered card recedes", async ({ page }) => {
    await page.goto("/")
    const items = page.locator("[data-stack-item]")
    expect(await items.first().evaluate((n) => getComputedStyle(n).position)).toBe("sticky")
    await expect(page.locator("[data-stack]")).toHaveAttribute("data-stack-ready", "", { timeout: 10_000 })
    await items.nth(1).scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollBy(0, 200))
    await expect
      .poll(() => page.locator("[data-stack-card]").first().evaluate((n) => new DOMMatrix(getComputedStyle(n).transform).a), { timeout: 4000 })
      .toBeLessThan(0.99)
  })

  test("/work: pinned horizontal gallery on desktop, native swipe elsewhere", async ({ page, isMobile }) => {
    await page.goto("/work")
    const gallery = page.locator("[data-gallery]")
    const track = page.locator("[data-gallery-track]")
    if (isMobile) {
      expect(await track.evaluate((n) => getComputedStyle(n).overflowX)).toBe("auto")
      expect(await track.evaluate((n) => n.scrollWidth > n.clientWidth)).toBe(true)
      return
    }
    await expect(gallery).toHaveAttribute("data-gallery-pinned", "", { timeout: 10_000 })
    const before = await track.evaluate((n) => new DOMMatrix(getComputedStyle(n).transform).m41)
    await gallery.scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollBy(0, 900))
    await expect.poll(() => track.evaluate((n) => new DOMMatrix(getComputedStyle(n).transform).m41), { timeout: 4000 }).toBeLessThan(before - 100)
    // Every case study stays reachable as a normal link.
    await expect(page.getByRole("link", { name: /Lire l.étude de cas/ }).first()).toBeAttached()
  })

  test("the bands react to scroll velocity (skew) and return to rest", async ({ page, isMobile }) => {
    test.skip(isMobile, "wheel input")
    await page.goto("/")
    await page.locator(".focus-bands").scrollIntoViewIfNeeded()
    await page.waitForTimeout(400)
    // skewX of the first band's track, from its transform matrix (c = tan(skew)).
    const skew = () =>
      page.locator(".focus-bands .pm-vmarquee-track").first().evaluate((n) => Math.abs(new DOMMatrix(getComputedStyle(n).transform).c))
    let peak = 0
    for (let i = 0; i < 14; i++) {
      await page.mouse.wheel(0, 160)
      peak = Math.max(peak, await skew())
    }
    expect(peak).toBeGreaterThan(0.01)
    // The loop pauses off-screen (skew frozen, invisible): bring the band back, then it settles.
    await page.locator(".focus-bands").scrollIntoViewIfNeeded()
    await expect.poll(skew, { timeout: 6000 }).toBeLessThan(0.005)
  })
})

test.describe("page transitions and cursor", () => {
  // V3: the View Transitions "circle" wrapper was replaced by the orchestrated
  // TransitionProvider (tests/e2e/transitions.spec.ts); the circle variant now
  // opens the contact page. Kept here: navigation stays fast and reversible.
  test("page transition settles quickly and navigation is not delayed", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop navigation bar")
    await page.goto("/")
    await expect(page.locator(".pm-route")).toBeAttached()
    const start = Date.now()
    await page.locator("header").getByRole("link", { name: "Expertise" }).first().click()
    await expect(page).toHaveURL(/\/expertise$/)
    expect(Date.now() - start).toBeLessThan(5000)
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
  })
})

test.describe("live preference change", () => {
  test("switching the OS to reduced motion mid-session unpins and shows everything", async ({ page, isMobile }) => {
    test.skip(isMobile, "pinned layout is desktop only")
    await page.goto("/")
    await expect(page.locator(".hero-seq")).toHaveAttribute("data-seq-ready", "", { timeout: 15_000 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expect(page.locator("html")).not.toHaveAttribute("data-motion-active", "")
    await expect(page.locator("html")).not.toHaveAttribute("data-pin", "")
    await expect(page.locator(".hero-seq")).not.toHaveAttribute("data-seq-ready", "")
    await expect.poll(() => page.locator(".hero-stage-figure").evaluate((n) => Number(getComputedStyle(n).opacity))).toBe(1)
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await expect(page.locator("html")).toHaveAttribute("data-pin", "")
  })
})
