/**
 * CPU profile (Chrome DevTools Protocol) of a wheel scroll through a page:
 * prints the functions with the most self time (JS) and the share of
 * "(program)" / "(garbage collector)" — to find what makes frames slow.
 * Usage: node scripts/motion-profile.cjs <url> [px=6000]
 */
const { chromium } = require("@playwright/test")
const [, , url, px = "6000"] = process.argv
;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(url, { waitUntil: "load" })
  await page.waitForTimeout(3500)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send("Profiler.enable")
  await cdp.send("Profiler.setSamplingInterval", { interval: 200 })
  await cdp.send("Profiler.start")
  for (let y = 0; y < +px; y += 80) { await page.mouse.wheel(0, 80); await page.waitForTimeout(16) }
  await page.waitForTimeout(800)
  const { profile } = await cdp.send("Profiler.stop")
  const byNode = new Map(profile.nodes.map((n) => [n.id, n]))
  const self = new Map()
  const dt = profile.timeDeltas
  profile.samples.forEach((id, i) => {
    const n = byNode.get(id)
    const f = n.callFrame
    const key = `${f.functionName || "(anon)"} ${f.url.split("/").pop()}:${f.lineNumber}:${f.columnNumber}`
    self.set(key, (self.get(key) || 0) + (dt[i] || 0) / 1000)
  })
  const total = [...self.values()].reduce((a, b) => a + b, 0)
  const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18)
  console.log(`total ${Math.round(total)} ms`)
  for (const [k, v] of top) console.log(`${Math.round(v).toString().padStart(6)} ms  ${(100 * v / total).toFixed(1).padStart(5)}%  ${k}`)
  await browser.close()
})()
