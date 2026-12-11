/**
 * Load metrics of a page (lab, local Chromium): LCP, CLS, JS transferred,
 * long tasks during load, and the duration of a client navigation (click →
 * new route visible and overlay gone) when a selector is given.
 *
 * Usage: node scripts/motion-vitals.cjs <url> [--mobile] [--nav "<css selector of a link>"]
 * Lab values only (WSL / software rendering): compare before / after on the
 * same machine, never present them as field data.
 */
const { chromium, devices } = require("playwright")

const args = process.argv.slice(2)
const url = args[0]
const mobile = args.includes("--mobile")
const navIndex = args.indexOf("--nav")
const navSelector = navIndex > -1 ? args[navIndex + 1] : null

;(async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext(mobile ? devices["Pixel 7"] : { viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", (error) => errors.push(String(error).slice(0, 200)))
  let jsBytes = 0
  page.on("response", async (response) => {
    if (response.request().resourceType() !== "script") return
    // Bytes on the wire (compressed), the same unit for every response.
    const sizes = await response.request().sizes().catch(() => null)
    if (sizes) jsBytes += sizes.responseBodySize
  })
  await page.addInitScript(() => {
    window.__vitals = { lcp: 0, cls: 0, longTasks: 0, longTaskMs: 0 }
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__vitals.lcp = entry.startTime
    }).observe({ type: "largest-contentful-paint", buffered: true })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__vitals.cls += entry.value
    }).observe({ type: "layout-shift", buffered: true })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__vitals.longTasks += 1
        window.__vitals.longTaskMs += entry.duration
      }
    }).observe({ type: "longtask", buffered: true })
  })
  await page.goto(url, { waitUntil: "networkidle" })
  await page.waitForTimeout(2500)
  const vitals = await page.evaluate(() => window.__vitals)
  const result = {
    url,
    mobile,
    lcpMs: Math.round(vitals.lcp),
    cls: Number(vitals.cls.toFixed(4)),
    longTasks: vitals.longTasks,
    longTaskMs: Math.round(vitals.longTaskMs),
    jsKB: Math.round(jsBytes / 1024),
    errors,
  }
  if (navSelector) {
    const before = page.url()
    const start = Date.now()
    await page.click(navSelector)
    await page.waitForURL((current) => current.toString() !== before, { timeout: 15000 })
    const urlChangedMs = Date.now() - start
    // Done when no transition overlay is visible any more (absent selector = immediately).
    await page.waitForFunction(() => !document.documentElement.hasAttribute("data-transition-phase"), null, { timeout: 15000 })
    result.navigation = { urlChangedMs, settledMs: Date.now() - start }
  }
  console.log(JSON.stringify(result))
  await browser.close()
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
