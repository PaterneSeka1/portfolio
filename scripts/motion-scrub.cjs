/**
 * Time-sliced captures of a scroll-driven scene: scrolls to fixed fractions of
 * a scene (0, 25, 50, 75, 100 % by default) and screenshots each state, then
 * checks that the states are actually different (pixel diff of downscaled
 * frames) — a class being present is not proof that something moved.
 *
 * Usage: node scripts/motion-scrub.cjs <url> <selector> <out.png> [json options]
 * options: { width, height, steps: [0,.25,.5,.75,1], mobile, reduced, wait }
 */
const { chromium, devices } = require("@playwright/test")

const [, , url, selector = "[data-sequence]", out = "scrub.png", raw = "{}"] = process.argv
const o = { width: 1440, height: 900, steps: [0, 0.25, 0.5, 0.75, 1], wait: 2600, settle: 900, ...JSON.parse(raw) }

;(async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext(
    o.mobile
      ? { ...devices["Pixel 7"], reducedMotion: o.reduced ? "reduce" : "no-preference" }
      : { viewport: { width: o.width, height: o.height }, reducedMotion: o.reduced ? "reduce" : "no-preference" },
  )
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(String(e)))
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  await page.goto(url, { waitUntil: "load" })
  await page.waitForTimeout(o.wait)
  const range = await page.evaluate((sel) => {
    const el = document.querySelector(sel)
    if (!el) return null
    const rect = el.getBoundingClientRect()
    const top = rect.top + scrollY
    return { top, distance: Math.max(1, el.offsetHeight - innerHeight) }
  }, selector)
  if (!range) throw new Error(`selector not found: ${selector}`)
  const shots = []
  for (const step of o.steps) {
    const y = Math.round(range.top + range.distance * step)
    await page.evaluate((target) => window.scrollTo({ top: target, behavior: "instant" }), y)
    await page.waitForTimeout(o.settle)
    const buffer = await page.screenshot({ type: "png" })
    const progress = await page.evaluate((sel) => document.querySelector(sel)?.style.getPropertyValue("--seq-progress") || "", selector)
    shots.push({ step, y, buffer, progress })
  }
  // Difference between consecutive states (downscaled grayscale, 0…1).
  const diffPage = await browser.newPage()
  const diffs = await diffPage.evaluate(async (images) => {
    const load = (src) => new Promise((resolve) => { const img = new Image(); img.onload = () => resolve(img); img.src = src })
    const pixels = async (src) => {
      const img = await load(src)
      const c = document.createElement("canvas")
      c.width = 96; c.height = 60
      const g = c.getContext("2d")
      g.drawImage(img, 0, 0, 96, 60)
      return g.getImageData(0, 0, 96, 60).data
    }
    const data = await Promise.all(images.map(pixels))
    const out = []
    for (let i = 1; i < data.length; i++) {
      let sum = 0
      for (let p = 0; p < data[i].length; p += 4) {
        const a = (data[i][p] + data[i][p + 1] + data[i][p + 2]) / 3
        const b = (data[i - 1][p] + data[i - 1][p + 1] + data[i - 1][p + 2]) / 3
        sum += Math.abs(a - b) / 255
      }
      out.push(+(sum / (data[i].length / 4)).toFixed(4))
    }
    return out
  }, shots.map((s) => `data:image/png;base64,${s.buffer.toString("base64")}`))
  const w = Math.round((page.viewportSize().width) * 0.3)
  const sheet = await browser.newPage({ viewport: { width: shots.length * (w + 4), height: 300 } })
  await sheet.setContent(
    `<body style="margin:0;background:#222;font:12px sans-serif;color:#ff0;display:flex;gap:4px">${shots
      .map((s, i) => `<div><img src="data:image/png;base64,${s.buffer.toString("base64")}" style="width:${w}px;display:block">${Math.round(s.step * 100)}% · y=${s.y} · seq=${s.progress}${i ? ` · Δ=${diffs[i - 1]}` : ""}</div>`)
      .join("")}</body>`,
  )
  await sheet.screenshot({ path: out, fullPage: true })
  console.log(JSON.stringify({ out, range, diffs, errors }, null, 2))
  await browser.close()
})()
