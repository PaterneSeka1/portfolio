/**
 * Films an animation sequence and builds a contact sheet (frames in a grid),
 * to review choreography frame by frame — not only the final state.
 * Usage: node scripts/motion-film.cjs <url> <out.png> [options as JSON]
 * options: { width, height, mobile, frames, interval, scrollSteps, scrollBy, reduced, wait, cols, scale }
 */
const { chromium, devices } = require("@playwright/test")

const [, , url, out = "film.png", raw = "{}"] = process.argv
const o = { width: 1440, height: 900, frames: 12, interval: 150, scrollSteps: 0, scrollBy: 450, wait: 0, cols: 4, scale: 0.34, ...JSON.parse(raw) }

;(async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext(
    o.mobile ? { ...devices["iPhone 13"], reducedMotion: o.reduced ? "reduce" : "no-preference" } : { viewport: { width: o.width, height: o.height }, reducedMotion: o.reduced ? "reduce" : "no-preference" },
  )
  const page = await context.newPage()
  const errors = []
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  page.on("pageerror", (e) => errors.push(String(e)))
  const shots = []
  const t0 = Date.now()
  await page.goto(url, { waitUntil: "commit" })
  for (let i = 0; i < (o.frames ?? 0); i++) {
    await page.waitForTimeout(i === 0 ? 120 : o.interval)
    shots.push({ label: `t+${Date.now() - t0}ms`, data: (await page.screenshot({ type: "jpeg", quality: 55 })).toString("base64") })
  }
  if (o.wait) {
    await page.waitForTimeout(o.wait)
    shots.push({ label: `settled t+${Date.now() - t0}ms`, data: (await page.screenshot({ type: "jpeg", quality: 60 })).toString("base64") })
  }
  for (let s = 1; s <= o.scrollSteps; s++) {
    await page.mouse.wheel(0, o.scrollBy)
    await page.waitForTimeout(o.stepWait ?? 650)
    const y = await page.evaluate(() => Math.round(scrollY))
    shots.push({ label: `scroll ${y}px`, data: (await page.screenshot({ type: "jpeg", quality: 55 })).toString("base64") })
  }
  const vw = page.viewportSize()
  const w = Math.round(vw.width * o.scale)
  const html = `<body style="margin:0;background:#222;font:12px sans-serif;color:#ff0;display:grid;grid-template-columns:repeat(${o.cols},${w}px);gap:4px">${shots
    .map((s) => `<div><img src="data:image/jpeg;base64,${s.data}" style="width:${w}px;display:block"><div>${s.label}</div></div>`)
    .join("")}</body>`
  const sheet = await browser.newPage({ viewport: { width: o.cols * (w + 4), height: 400 } })
  await sheet.setContent(html)
  await sheet.screenshot({ path: out, fullPage: true })
  console.log(JSON.stringify({ out, frames: shots.length, errors }))
  await browser.close()
})()
