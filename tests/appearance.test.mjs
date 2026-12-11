/** Lot 4 : calendrier des thèmes événementiels (fonctions pures). */
import { test } from "node:test"
import assert from "node:assert/strict"

import { gregorianEaster } from "../features/appearance/domain/easter.js"
import { isValidTimeZone, zonedParts, zonedToInstant } from "../features/appearance/domain/zoned-time.js"
import { normalizeRule, occurrences } from "../features/appearance/domain/calendar.js"
import { findOverlaps, resolveAppearance } from "../features/appearance/domain/resolve.js"
import { PALETTES, THEMES, presentTheme } from "../features/appearance/domain/themes.js"

const TZ = "Africa/Abidjan"
const at = (iso) => new Date(iso).getTime()

test("Gregorian Easter matches published dates", () => {
  const known = {
    2000: "04-23", 2008: "03-23", 2011: "04-24", 2019: "04-21", 2024: "03-31", 2025: "04-20",
    2026: "04-05", 2027: "03-28", 2028: "04-16", 2029: "04-01", 2030: "04-21", 2038: "04-25", 2285: "03-22",
  }
  for (const [year, date] of Object.entries(known)) {
    const easter = gregorianEaster(Number(year))
    assert.equal(`${String(easter.month).padStart(2, "0")}-${String(easter.day).padStart(2, "0")}`, date, year)
  }
  assert.throws(() => gregorianEaster(1500), RangeError)
})

test("Easter is never the same day every year", () => {
  const days = new Set([2026, 2027, 2028, 2029].map((year) => JSON.stringify(gregorianEaster(year))))
  assert.equal(days.size, 4)
})

test("local wall time converts without ambiguity, including zones with daylight saving", () => {
  assert.ok(isValidTimeZone(TZ))
  assert.equal(isValidTimeZone("Mars/Olympus"), false)
  assert.equal(zonedToInstant({ year: 2026, month: 12, day: 24 }, TZ), at("2026-12-24T00:00:00Z"))
  assert.equal(zonedToInstant({ year: 2026, month: 7, day: 1, hour: 10 }, "Europe/Paris"), at("2026-07-01T08:00:00Z"))
  assert.equal(zonedToInstant({ year: 2026, month: 1, day: 1, hour: 10 }, "Europe/Paris"), at("2026-01-01T09:00:00Z"))
  assert.deepEqual(zonedParts(at("2026-12-31T23:30:00Z"), "Africa/Lagos").day, 1)
})

test("annual period crossing 31 December covers both years, end excluded", () => {
  const rule = normalizeRule({ kind: "annual", start: "12-20", end: "01-03" }).rule
  const list = occurrences(rule, TZ, 2026, 2027)
  const crossing = list.find((item) => item.year === 2026)
  assert.equal(crossing.start, at("2026-12-20T00:00:00Z"))
  assert.equal(crossing.end, at("2027-01-03T00:00:00Z"))
  const events = [{ id: "e1", slug: "fetes", title: "Fêtes", status: "active", theme: "christmas", priority: 1, rule }]
  assert.equal(resolveAppearance({ now: at("2027-01-02T23:59:59Z"), timezone: TZ, events }).theme, "christmas")
  assert.equal(resolveAppearance({ now: at("2027-01-03T00:00:00Z"), timezone: TZ, events }).theme, "normal")
  assert.equal(resolveAppearance({ now: at("2026-12-20T00:00:00Z"), timezone: TZ, events }).theme, "christmas", "start included")
})

test("Easter rule follows the computed Sunday and accepts an editorial adjustment", () => {
  const rule = normalizeRule({ kind: "easter", startOffset: -2, endOffset: 2, adjustments: { 2028: "2028-04-09" } }).rule
  const [y2027] = occurrences(rule, TZ, 2027, 2027)
  assert.equal(y2027.start, at("2027-03-26T00:00:00Z"))
  assert.equal(y2027.end, at("2027-03-30T00:00:00Z"))
  const [y2028] = occurrences(rule, TZ, 2028, 2028)
  assert.equal(y2028.start, at("2028-04-07T00:00:00Z"), "adjusted Sunday used")
  assert.equal(normalizeRule({ kind: "easter", startOffset: 2, endOffset: 1 }).ok, false)
})

test("invalid rules are refused with a message", () => {
  assert.equal(normalizeRule({ kind: "range", start: "2026-12-10T00:00", end: "2026-12-01T00:00" }).ok, false)
  assert.equal(normalizeRule({ kind: "annual", start: "02-30", end: "03-01" }).ok, false)
  assert.equal(normalizeRule({ kind: "dates", ranges: [] }).ok, false)
  assert.equal(normalizeRule({ kind: "cron" }).ok, false)
  assert.equal(normalizeRule({ kind: "dates", ranges: [{ start: "2027-05-16", end: "2027-05-18" }] }).ok, true)
})

const christmas = { id: "c", slug: "noel", title: "Noël", status: "active", theme: "christmas", priority: 10, rule: { kind: "annual", start: "12-15", end: "12-27" } }
const newYear = { id: "n", slug: "nouvel-an", title: "Nouvel An", status: "active", theme: "new-year", priority: 10, rule: { kind: "annual", start: "12-26", end: "01-03" } }
const custom = { id: "x", slug: "lancement", title: "Lancement", status: "draft", theme: "custom", priority: 99, rule: { kind: "range", start: "2026-12-01T00:00", end: "2027-02-01T00:00" } }

test("no event: normal theme with the next transition", () => {
  const decision = resolveAppearance({ now: at("2026-11-01T12:00:00Z"), timezone: TZ, events: [christmas] })
  assert.equal(decision.theme, "normal")
  assert.equal(decision.source, "default")
  assert.equal(decision.nextTransition, at("2026-12-15T00:00:00Z"))
})

test("overlap with equal priority: the shorter, more specific period wins, stably", () => {
  const now = at("2026-12-26T10:00:00Z")
  const one = resolveAppearance({ now, timezone: TZ, events: [christmas, newYear] })
  const two = resolveAppearance({ now, timezone: TZ, events: [newYear, christmas] })
  // Nouvel An (8 days) is more specific than Noël (12 days).
  assert.equal(one.theme, "new-year")
  assert.equal(two.theme, "new-year", "order of input does not matter")
  assert.equal(one.collisions.length, 1)
  assert.equal(one.collisions[0].samePriority, true)
  assert.equal(one.nextTransition, at("2026-12-27T00:00:00Z"))
  assert.equal(resolveAppearance({ now: at("2026-12-25T23:00:00Z"), timezone: TZ, events: [christmas, newYear] }).theme, "christmas")
  assert.equal(resolveAppearance({ now: at("2026-12-26T10:00:00Z"), timezone: TZ, events: [{ ...christmas, priority: 11 }, newYear] }).theme, "christmas", "priority first")
})

test("higher priority wins; draft events are ignored", () => {
  const now = at("2026-12-20T10:00:00Z")
  assert.equal(resolveAppearance({ now, timezone: TZ, events: [christmas, custom] }).theme, "christmas")
  assert.equal(resolveAppearance({ now, timezone: TZ, events: [christmas, { ...custom, status: "active" }] }).theme, "custom")
})

test("general switch-off beats everything; override expires back to the calendar", () => {
  const now = at("2026-12-20T10:00:00Z")
  assert.equal(resolveAppearance({ now, timezone: TZ, mode: "off", override: { theme: "easter" }, events: [christmas] }).theme, "normal")
  const active = resolveAppearance({ now, timezone: TZ, mode: "manual", override: { theme: "easter", until: "2026-12-21T00:00:00Z" }, events: [christmas] })
  assert.equal(active.theme, "easter")
  assert.equal(active.source, "override")
  assert.equal(active.nextTransition, at("2026-12-21T00:00:00Z"))
  const expired = resolveAppearance({ now: at("2026-12-21T00:00:00Z"), timezone: TZ, mode: "manual", override: { theme: "easter", until: "2026-12-21T00:00:00Z" }, events: [christmas] })
  assert.equal(expired.theme, "christmas")
  assert.match(expired.reason, /Dérogation expirée/)
})

test("overlaps of the year are listed with their winner", () => {
  const overlaps = findOverlaps([christmas, newYear, custom], TZ, 2026)
  assert.equal(overlaps.length, 1)
  assert.equal(overlaps[0].winner, "n")
  assert.equal(overlaps[0].start, at("2026-12-26T00:00:00Z"))
})

/** WCAG relative luminance contrast. */
function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

test("every allowed palette keeps readable contrast on the site", () => {
  for (const [key, palette] of Object.entries(PALETTES)) {
    assert.ok(contrast(palette.accent, "#ffffff") >= 4.5, `${key}: white text on accent`)
    assert.ok(contrast(palette.accentLight, "#09131e") >= 4.5, `${key}: light accent on ink`)
  }
})

test("presentation only uses options allowed by the theme", () => {
  const view = presentTheme("easter", { options: { palette: "berry", engine: "snow", badge: "flower" }, intensity: "festive", scope: { particles: false, evil: true }, messageEn: "" }, "en")
  assert.equal(view.palette, THEMES.easter.palette, "disallowed palette falls back")
  assert.equal(view.badge, "flower")
  assert.equal(view.engine, "none", "particles switched off")
  assert.equal(view.message, "Happy Easter")
  assert.equal(view.density, 1.5)
  assert.equal(presentTheme("unknown", null).theme, "normal")
  assert.equal(presentTheme("normal", { messageFr: "Bonjour" }).message, "")
})

test("the boot script is callable on the server and cannot break out of its tag", async () => {
  const { eventBootScript } = await import("../features/appearance/domain/boot.js")
  const source = await import("node:fs").then((fs) => fs.readFileSync(new URL("../features/appearance/domain/boot.js", import.meta.url), "utf8"))
  assert.equal(/^\s*["']use client["']/.test(source), false, "server-callable module")
  const script = eventBootScript('christmas:noel:</script><script>alert(1)')
  assert.equal(script.includes("</script"), false)
  assert.doesNotThrow(() => new Function(script))
})

test("modules called by the server layout are not client modules", async () => {
  const fs = await import("node:fs")
  const layout = fs.readFileSync(new URL("../app/[locale]/layout.jsx", import.meta.url), "utf8")
  for (const [, names, path] of layout.matchAll(/import\s+(?:\w+\s*,\s*)?\{([^}]+)\}\s+from\s+"([^"]+)"/g)) {
    if (!path.startsWith(".")) continue
    const file = new URL(path.replace(/^\.\.\/\.\.\//, "../"), import.meta.url)
    const candidates = [file, new URL(`${file.href}.js`), new URL(`${file.href}.jsx`)].filter((url) => fs.existsSync(url) && fs.statSync(url).isFile())
    if (!candidates.length) continue
    const text = fs.readFileSync(candidates[0], "utf8")
    assert.equal(/^\s*["']use client["']/.test(text), false, `${path} exports {${names.trim()}} called by the server layout from a client module`)
  }
})
