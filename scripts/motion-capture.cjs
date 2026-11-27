/**
 * Captures + lab metrics of the public pages (Playwright, Chromium).
 * Usage: node scripts/motion-capture.cjs <baseUrl> <outDir> [label]
 * Writes JPEG screenshots (desktop 1440, mobile 390) and metrics.json:
 * LCP, CLS, JS transferred (KB), requests, long tasks, console errors.
 * Lab measurements only: not field data.
 */
const { chromium, devices } = require("@playwright/test")
const fs = require("fs")
const path = require("path")

const [, , baseUrl = "http://localhost:3100", outDir = "docs/motion/captures/tmp"] = process.argv
const PAGES = [
  ["home", "/"],
  ["home-en", "/en"],
  ["work", "/work"],
  ["case", "/work/rh-vedem"],
  ["expertise", "/expertise"],
  ["about", "/about"],
  ["contact", "/contact"],
]

async function measure(page, url) {
  const errors = []
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  page.on("pageerror", (e) => errors.push(String(e)))
  let js = 0
  let requests = 0
  const pending = []
  page.on("requestfinished", (request) => {
    requests++
    if (request.resourceType() !== "script") return
    // Encoded (compressed) bytes actually transferred.
    pending.push(request.sizes().then((sizes) => { js += sizes.responseBodySize }).catch(() => {}))
  })
  await page.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, longTasks: 0, longTaskMs: 0 }
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime }).observe({ type: "largest-contentful-paint", buffered: true })
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value }).observe({ type: "layout-shift", buffered: true })
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__m.longTasks++; window.__m.longTaskMs += e.duration } }).observe({ type: "longtask", buffered: true })
  })
  const t0 = Date.now()
  await page.goto(url, { waitUntil: "networkidle" })
  const load = Date.now() - t0
  await page.waitForTimeout(2500)
  const m = await page.evaluate(() => window.__m)
  await Promise.all(pending)
  return { load, ...m, jsKB: Math.round(js / 1024), requests, errors }
}

;(async () => {
  fs.mkdirSync(outDir, { recursive: true })
  const browser = await chromium.launch()
  const results = {}
  for (const [profile, ctxOpts] of [
    ["desktop", { viewport: { width: 1440, height: 900 } }],
    ["mobile", { ...devices["iPhone 13"], defaultBrowserType: undefined }],
  ]) {
    for (const [name, p] of PAGES) {
      const ctx = await browser.newContext(ctxOpts)
      const page = await ctx.newPage()
      const r = await measure(page, baseUrl + p)
      // Scroll through the page so scroll reveals run, then back to top.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 120)) }
        window.scrollTo({ top: 0, behavior: "instant" })
      })
      await page.waitForTimeout(900)
      await page.screenshot({ path: path.join(outDir, `${name}-${profile}.jpg`), type: "jpeg", quality: 62, fullPage: name === "home" })
      results[`${name}-${profile}`] = r
      await ctx.close()
    }
  }
  fs.writeFileSync(path.join(outDir, "metrics.json"), JSON.stringify(results, null, 2))
  console.log(JSON.stringify(results, null, 1))
  await browser.close()
})()
