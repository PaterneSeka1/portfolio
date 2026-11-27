/**
 * Scroll performance in the lab (Chromium, Playwright): scrolls a page from
 * top to bottom with wheel events and records, during the scroll:
 * frame intervals (rAF) → frames > 20 ms and > 33 ms, p95 frame time,
 * long tasks (count, total ms), JS heap after the run (Chromium only),
 * plus a navigation burst (5 fast route changes) to look for leaks.
 * Lab data only, one machine (WSL2, software GPU in headless): compare
 * versions with each other, not with field data.
 * Usage: node scripts/motion-perf.cjs <baseUrl> <out.json> [path=/] [--mobile]
 */
const fs = require("node:fs")
const { chromium, devices } = require("@playwright/test")
const [, , base = "http://localhost:3100", out = "perf.json", path = "/", flag] = process.argv
const mobile = flag === "--mobile"

;(async () => {
  const browser = await chromium.launch({ args: ["--enable-precise-memory-info"] })
  const context = await browser.newContext(mobile ? { ...devices["Pixel 7"] } : { viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  // Diagnostics: PERF_NO_WEBGL=1 refuses WebGL contexts (CSS fallback),
  // PERF_CSS="selector{...}" injects a stylesheet (e.g. to disable an effect).
  if (process.env.PERF_NO_WEBGL) {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/.test(type) ? null : get.call(this, type, ...rest)
      }
    })
  }
  if (process.env.PERF_CSS) {
    await page.addInitScript((css) => {
      document.addEventListener("DOMContentLoaded", () => {
        const style = document.createElement("style")
        style.textContent = css
        document.head.append(style)
      })
    }, process.env.PERF_CSS)
  }
  const errors = []
  page.on("pageerror", (e) => errors.push(String(e)))
  await page.goto(base + path, { waitUntil: "load" })
  await page.waitForTimeout(3000)
  await page.evaluate(() => {
    window.__frames = []
    window.__long = []
    let last = performance.now()
    const loop = (t) => { window.__frames.push(t - last); last = t; window.__raf = requestAnimationFrame(loop) }
    window.__raf = requestAnimationFrame(loop)
    new PerformanceObserver((list) => list.getEntries().forEach((e) => window.__long.push(e.duration))).observe({ type: "longtask", buffered: false })
  })
  const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
  const t0 = Date.now()
  if (mobile) {
    for (let y = 0; y < height; y += 40) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(16) }
  } else {
    for (let y = 0; y < height + 400; y += 80) { await page.mouse.wheel(0, 80); await page.waitForTimeout(16) }
  }
  await page.waitForTimeout(1200)
  const duration = Date.now() - t0
  const result = await page.evaluate(() => {
    cancelAnimationFrame(window.__raf)
    const f = window.__frames.slice(2).sort((a, b) => a - b)
    const p = (q) => +f[Math.min(f.length - 1, Math.floor(f.length * q))].toFixed(1)
    return {
      frames: f.length,
      over20ms: f.filter((x) => x > 20).length,
      over33ms: f.filter((x) => x > 33).length,
      p50: p(0.5), p95: p(0.95), max: +f[f.length - 1].toFixed(1),
      longTasks: window.__long.length,
      longTasksMs: Math.round(window.__long.reduce((a, b) => a + b, 0)),
      heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    }
  })
  // Navigation burst: heap before / after 5 fast client navigations and back.
  let heapAfterNav = null
  if (!mobile) {
    for (const href of ["/work", "/expertise", "/about", "/contact", "/"]) {
      await page.evaluate((h) => document.querySelector(`a[href$="${h}"]`)?.click(), href)
      await page.waitForTimeout(700)
    }
    await page.waitForTimeout(1500)
    heapAfterNav = await page.evaluate(() => (performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null))
  }
  const report = { url: base + path, mobile, scrollMs: duration, ...result, heapAfterNavMB: heapAfterNav, errors }
  fs.writeFileSync(out, JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report))
  await browser.close()
})()
