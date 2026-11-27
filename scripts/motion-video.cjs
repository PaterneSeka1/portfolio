/**
 * Records real browser videos (WebM) of scripted visits, to compare motion
 * versions side by side (V1 baseline vs V2) — not only final states.
 *
 * Usage: node scripts/motion-video.cjs <baseUrl> <outDir> [scenario,...]
 * Scenarios: home-desktop, home-mobile, work-desktop, about-desktop,
 *            expertise-desktop, nav-desktop, hero-reverse, home-reduced
 * Each scenario writes <outDir>/<scenario>.webm and a frame strip
 * <outDir>/<scenario>.png (one screenshot per scroll step).
 */
const fs = require("node:fs")
const path = require("node:path")
const { chromium, devices } = require("@playwright/test")

const [, , baseUrl = "http://localhost:3100", outDir = "captures", only] = process.argv
const desktop = { viewport: { width: 1440, height: 900 } }
const mobile = { ...devices["Pixel 7"] }

/** Smooth wheel scroll: many small wheel events like a real trackpad. */
async function wheel(page, distance, { step = 60, pause = 16 } = {}) {
  const n = Math.ceil(Math.abs(distance) / step)
  for (let i = 0; i < n; i++) {
    await page.mouse.wheel(0, Math.sign(distance) * step)
    await page.waitForTimeout(pause)
  }
}

/** Touch-like scroll for mobile contexts (wheel is not available on touch). */
async function swipe(page, distance, steps = 24) {
  for (let i = 0; i < steps; i++) {
    await page.evaluate((d) => window.scrollBy(0, d), distance / steps)
    await page.waitForTimeout(24)
  }
}

const scenarios = {
  "home-desktop": { context: desktop, async run(page, shot) {
    await page.goto(baseUrl + "/", { waitUntil: "load" })
    await page.waitForTimeout(2600)
    await shot("load")
    for (let i = 0; i < 22; i++) {
      await wheel(page, 450)
      await page.waitForTimeout(350)
      await shot(`s${i}`)
    }
  } },
  "hero-reverse": { context: desktop, async run(page, shot) {
    await page.goto(baseUrl + "/", { waitUntil: "load" })
    await page.waitForTimeout(2400)
    await wheel(page, 2600, { step: 40 })
    await shot("down")
    await wheel(page, -1400, { step: 40 })
    await shot("up")
    await wheel(page, 2600, { step: 120, pause: 8 })
    await shot("fast")
  } },
  "home-mobile": { context: mobile, async run(page, shot) {
    await page.goto(baseUrl + "/", { waitUntil: "load" })
    await page.waitForTimeout(2600)
    await shot("load")
    for (let i = 0; i < 18; i++) {
      await swipe(page, 600)
      await page.waitForTimeout(300)
      await shot(`s${i}`)
    }
  } },
  "work-desktop": { context: desktop, async run(page, shot) {
    await page.goto(baseUrl + "/work", { waitUntil: "load" })
    await page.waitForTimeout(1500)
    await shot("load")
    for (let i = 0; i < 16; i++) {
      await wheel(page, 450)
      await page.waitForTimeout(300)
      await shot(`s${i}`)
    }
  } },
  "about-desktop": { context: desktop, async run(page, shot) {
    await page.goto(baseUrl + "/about", { waitUntil: "load" })
    await page.waitForTimeout(1500)
    for (let i = 0; i < 14; i++) {
      await wheel(page, 450)
      await page.waitForTimeout(300)
      await shot(`s${i}`)
    }
  } },
  "expertise-desktop": { context: desktop, async run(page, shot) {
    await page.goto(baseUrl + "/expertise", { waitUntil: "load" })
    await page.waitForTimeout(1500)
    for (let i = 0; i < 14; i++) {
      await wheel(page, 450)
      await page.waitForTimeout(300)
      await shot(`s${i}`)
    }
  } },
  "nav-desktop": { context: desktop, async run(page, shot) {
    await page.goto(baseUrl + "/", { waitUntil: "load" })
    await page.waitForTimeout(2400)
    for (const href of ["/work", "/expertise", "/about", "/contact", "/"]) {
      await page.locator(`header a[href$="${href === "/" ? "/" : href}"]`).first().click().catch(() => {})
      await page.waitForTimeout(350)
      await shot(href.replace("/", "") || "home")
      await page.waitForTimeout(900)
    }
    await page.goBack()
    await page.waitForTimeout(900)
    await shot("back")
  } },
  "home-reduced": { context: { ...desktop, reducedMotion: "reduce" }, async run(page, shot) {
    await page.goto(baseUrl + "/", { waitUntil: "load" })
    await page.waitForTimeout(600)
    await shot("load")
    for (let i = 0; i < 6; i++) {
      await wheel(page, 900)
      await page.waitForTimeout(200)
      await shot(`s${i}`)
    }
  } },
}

;(async () => {
  fs.mkdirSync(outDir, { recursive: true })
  const wanted = only ? only.split(",") : Object.keys(scenarios)
  const browser = await chromium.launch()
  const report = {}
  for (const name of wanted) {
    const scenario = scenarios[name]
    if (!scenario) continue
    const size = scenario.context.viewport ?? { width: 412, height: 915 }
    const context = await browser.newContext({
      reducedMotion: "no-preference",
      ...scenario.context,
      recordVideo: { dir: outDir, size },
    })
    const page = await context.newPage()
    const errors = []
    page.on("pageerror", (error) => errors.push(String(error)))
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()))
    const shots = []
    const shot = async (label) => shots.push({ label, data: (await page.screenshot({ type: "jpeg", quality: 50 })).toString("base64") })
    await scenario.run(page, shot)
    const video = page.video()
    await context.close()
    const target = path.join(outDir, `${name}.webm`)
    if (video) fs.renameSync(await video.path(), target)
    const w = Math.round(size.width * (size.width > 800 ? 0.25 : 0.45))
    const sheet = await browser.newPage({ viewport: { width: 6 * (w + 4), height: 400 } })
    await sheet.setContent(
      `<body style="margin:0;background:#222;font:11px sans-serif;color:#ff0;display:grid;grid-template-columns:repeat(6,${w}px);gap:4px">${shots
        .map((s) => `<div><img src="data:image/jpeg;base64,${s.data}" style="width:${w}px;display:block">${s.label}</div>`)
        .join("")}</body>`,
    )
    await sheet.screenshot({ path: path.join(outDir, `${name}.png`), fullPage: true })
    await sheet.close()
    report[name] = { video: target, frames: shots.length, errors }
  }
  await browser.close()
  console.log(JSON.stringify(report, null, 2))
})()
