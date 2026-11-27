/**
 * High-frequency frames of a short interaction through the Chrome DevTools
 * screencast (much faster than page.screenshot): used to check transitions
 * (page change, menu) frame by frame.
 * Usage: node scripts/motion-screencast.cjs <url> <out.png> <action> [json]
 * actions: nav:<href suffix> | menu
 */
const { chromium, devices } = require("@playwright/test")
const [, , url, out, action = "nav:/work", raw = "{}"] = process.argv
const o = { duration: 1200, cols: 6, mobile: false, ...JSON.parse(raw) }
;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage(o.mobile ? { ...devices["Pixel 7"] } : { viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on("pageerror", (e) => errors.push(String(e)))
  await page.goto(url, { waitUntil: "load" })
  await page.waitForTimeout(4200)
  const cdp = await page.context().newCDPSession(page)
  const frames = []
  const t0 = Date.now()
  cdp.on("Page.screencastFrame", async ({ data, sessionId }) => {
    frames.push({ t: Date.now() - t0, data })
    await cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {})
  })
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 40, everyNthFrame: 1 })
  await page.waitForTimeout(150)
  if (action.startsWith("nav:")) {
    const link = page.locator(`header nav a[href$="${action.slice(4)}"]`).first()
    const box = await link.boundingBox()
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  } else if (action === "menu") {
    await page.getByRole("button", { name: /menu/i }).first().click()
  }
  await page.waitForTimeout(o.duration)
  await cdp.send("Page.stopScreencast")
  const picked = frames.filter((_, i) => i % Math.max(1, Math.floor(frames.length / 18)) === 0).slice(0, 18)
  const w = o.mobile ? 200 : 300
  const sheet = await browser.newPage({ viewport: { width: o.cols * (w + 4), height: 300 } })
  await sheet.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${o.cols},${w}px);gap:4px;background:#222;color:#ff0;font:11px sans-serif">${picked.map((f) => `<div><img style="width:${w}px;display:block" src="data:image/jpeg;base64,${f.data}">t+${f.t}ms</div>`).join("")}</body>`)
  await sheet.screenshot({ path: out, fullPage: true })
  console.log(JSON.stringify({ frames: frames.length, errors }))
  await browser.close()
})()
