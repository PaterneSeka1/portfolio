/**
 * Lighthouse (mobile simulated throttling, lab data) on a Chromium started by
 * Playwright: works where Lighthouse cannot launch Chrome itself (WSL, CI).
 * Usage: node scripts/lighthouse.cjs <url> <out.json>   (needs `npx lighthouse@12`)
 */
const { chromium } = require("@playwright/test")
const { execFileSync } = require("child_process")

const [, , url, out] = process.argv
;(async () => {
  const browser = await chromium.launch({ args: ["--remote-debugging-port=9333"] })
  try {
    execFileSync("npx", ["-y", "lighthouse@12", url, "--port=9333", "--only-categories=performance,accessibility,best-practices,seo", "--output=json", `--output-path=${out}`, "--quiet"], { stdio: "inherit" })
  } finally {
    await browser.close()
  }
  const r = require(require("path").resolve(out))
  const a = r.audits
  console.log(url, Object.fromEntries(Object.entries(r.categories).map(([k, v]) => [k, Math.round(v.score * 100)])), "FCP", a["first-contentful-paint"].displayValue, "LCP", a["largest-contentful-paint"].displayValue, "TBT", a["total-blocking-time"].displayValue, "CLS", a["cumulative-layout-shift"].displayValue)
})()
