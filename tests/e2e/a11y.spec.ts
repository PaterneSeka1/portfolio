import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

/**
 * Automated accessibility checks (axe-core, WCAG 2.0/2.1/2.2 A and AA rules)
 * after animations have settled. Automated checks cover only part of WCAG:
 * see docs/motion/ACCESSIBILITY_REPORT.md for the manual checks.
 */
const PAGES = ["/", "/work", "/work/rh-vedem", "/expertise", "/about", "/contact", "/en"]

for (const reduced of [false, true]) {
  test.describe(reduced ? "reduced motion" : "full motion", () => {
    test.use({ reducedMotion: reduced ? "reduce" : "no-preference" })
    for (const path of PAGES) {
      test(`axe: ${path}`, async ({ page }) => {
        await page.goto(path)
        await page.waitForLoadState("networkidle")
        // Let every reveal run: scroll through the page, then wait for the intro to end.
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 400) {
            window.scrollTo({ top: y, behavior: "instant" })
            await new Promise((resolve) => setTimeout(resolve, 60))
          }
          window.scrollTo({ top: 0, behavior: "instant" })
        })
        await page.waitForTimeout(2500)
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          // Decorative marquees (aria-hidden, content repeated elsewhere): WCAG 1.4.3 "pure decoration" exception.
          .exclude(".pm-marquee[aria-hidden]")
          .exclude(".pm-vmarquee[aria-hidden]")
          .exclude(".focus-bands[aria-hidden]")
          .analyze()
        const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")
        const summary = serious.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(" ")}`)
        expect(summary, summary.join("\n")).toEqual([])
      })
    }
  })
}
