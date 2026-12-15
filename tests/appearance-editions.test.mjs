/** Refonte des éditions saisonnières : registre, année de référence, rendu classique (fonctions pures). */
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

import { celebratedYear } from "../features/appearance/domain/calendar.js"
import { resolveAppearance } from "../features/appearance/domain/resolve.js"
import { presentDecision, withClassicPreference } from "../features/appearance/domain/presentation.js"
import { DEFAULT_SCOPE, EDITIONS, PALETTES, SCOPES, THEMES, presentTheme } from "../features/appearance/domain/themes.js"
import { EDITION_CLASSIC, EDITION_COOKIE } from "../features/appearance/domain/boot.js"

const TZ = "Africa/Abidjan"
const at = (iso) => new Date(iso).getTime()

const christmas = { id: "c", slug: "noel", title: "Noël", status: "active", theme: "christmas", priority: 10, rule: { kind: "annual", start: "12-15", end: "12-27" } }
const newYear = { id: "n", slug: "nouvel-an", title: "Nouvel An", status: "active", theme: "new-year", priority: 10, rule: { kind: "annual", start: "12-27", end: "01-06" } }
const easter = { id: "p", slug: "paques", title: "Pâques", status: "active", theme: "easter", priority: 10, rule: { kind: "easter", startOffset: -3, endOffset: 2 } }
const events = [christmas, newYear, easter]
const view = (iso, extra = {}) => presentDecision(resolveAppearance({ now: at(iso), timezone: TZ, events, ...extra }), "fr")

test("each seasonal theme has its own edition; other themes keep the classic home", () => {
  assert.equal(THEMES.christmas.edition, "atelier")
  assert.equal(THEMES.easter.edition, "aube")
  assert.equal(THEMES["new-year"].edition, "chapitre")
  for (const key of ["normal", "valentine", "custom"]) assert.equal(THEMES[key].edition, null, key)
  const compositions = Object.values(EDITIONS).map((edition) => `${edition.hero}/${edition.portrait}/${edition.showcase}/${edition.surface}`)
  assert.equal(new Set(compositions).size, 3, "three distinct compositions, not three colourings")
})

test("presentation exposes the edition, and options saved before the redesign stay valid", () => {
  // An event stored before the "edition" zone existed: scope without the key, old options.
  const stored = { options: { palette: "pine", engine: "snow", badge: "snowflake" }, scope: { banner: true, logo: true, particles: true, pattern: true }, intensity: "subtle" }
  const result = presentTheme("christmas", stored, "fr")
  assert.equal(result.edition, "atelier")
  assert.equal(result.palette, "pine")
  assert.equal(result.engine, "snow")
  assert.equal(result.badge, "snowflake")
  // Easter events that saved the petals engine keep it; the new default is a quiet edition.
  assert.equal(presentTheme("easter", { options: { engine: "petals" } }).engine, "petals")
  assert.equal(presentTheme("easter", null).engine, "none")
  // The admin can keep the palette and decors but switch the home staging off.
  assert.equal(presentTheme("christmas", { scope: { edition: false } }).edition, null)
  assert.equal(presentTheme("normal", null).edition, null)
  assert.ok(Object.hasOwn(SCOPES, "edition") && DEFAULT_SCOPE.edition === true)
})

test("the New Year shows the same year on 31 December and 1 January", () => {
  const eve = view("2026-12-31T23:59:00Z")
  const day = view("2027-01-01T00:00:00Z")
  assert.equal(eve.theme, "new-year")
  assert.equal(day.theme, "new-year")
  assert.equal(eve.editionYear, 2027)
  assert.equal(day.editionYear, 2027)
  assert.equal(view("2027-01-05T23:00:00Z").editionYear, 2027, "last day of the occurrence")
  // Next occurrence, next year.
  assert.equal(view("2027-12-28T10:00:00Z").editionYear, 2028)
})

test("the celebrated year follows the occurrence start in the site zone", () => {
  assert.equal(celebratedYear(at("2026-12-27T00:00:00Z"), TZ), 2027)
  assert.equal(celebratedYear(at("2027-01-01T00:00:00Z"), TZ), 2027)
  // 31 Dec 23:30 UTC is already 1 January in Lagos (UTC+1): same reference year either way.
  assert.equal(celebratedYear(at("2026-12-31T23:30:00Z"), "Africa/Lagos"), 2027)
  assert.equal(celebratedYear(at("2027-03-01T00:00:00Z"), TZ), 2027)
})

test("an override without period derives the year from now; other editions carry no year", () => {
  const override = view("2026-12-31T12:00:00Z", { mode: "manual", override: { theme: "new-year" } })
  assert.equal(override.editionYear, 2027)
  // Noël and Pâques compute a year too (the edition is active); only the New Year composition shows it.
  assert.equal(view("2026-12-20T12:00:00Z").edition, "atelier")
  assert.equal(view("2026-11-20T12:00:00Z").editionYear, null, "no edition, no year")
})

test("boundaries: Noël → Nouvel An → normal, Easter on its moving date", () => {
  assert.equal(view("2026-12-14T23:59:59Z").edition, null, "before Noël")
  assert.equal(view("2026-12-15T00:00:00Z").edition, "atelier", "start included")
  assert.equal(view("2026-12-26T23:59:59Z").edition, "atelier")
  assert.equal(view("2026-12-27T00:00:00Z").edition, "chapitre", "Noël ends, Nouvel An starts")
  const last = view("2027-01-05T23:59:59Z")
  assert.equal(last.edition, "chapitre")
  assert.equal(last.nextTransition, at("2027-01-06T00:00:00Z"), "the page refreshes at the end")
  const after = view("2027-01-06T00:00:00Z")
  assert.equal(after.theme, "normal", "end excluded: back to normal")
  assert.equal(after.edition, null)
  assert.equal(after.editionYear, null)
  // Easter 2027 = 28 March, 2028 = 16 April: the edition follows the computed Sunday.
  assert.equal(view("2027-03-25T00:00:00Z").edition, "aube")
  assert.equal(view("2027-03-29T23:59:59Z").edition, "aube")
  assert.equal(view("2027-03-30T00:00:00Z").edition, null)
  assert.equal(view("2028-03-28T12:00:00Z").edition, null, "not on last year's date")
  assert.equal(view("2028-04-14T12:00:00Z").edition, "aube")
})

test("general switch-off and override keep their priority over the editions", () => {
  assert.equal(view("2026-12-20T12:00:00Z", { mode: "off" }).edition, null)
  assert.equal(view("2026-12-20T12:00:00Z", { mode: "manual", override: { theme: "easter" } }).edition, "aube")
})

test("classic rendering removes the whole edition but keeps the way back and the next transition", () => {
  const active = view("2026-12-20T12:00:00Z")
  const classic = withClassicPreference(active, "fr")
  assert.equal(classic.theme, "normal")
  assert.equal(classic.edition, null)
  assert.equal(classic.message, "")
  assert.equal(classic.badge, "none")
  assert.equal(classic.engine, "none")
  assert.equal(classic.pattern, null)
  assert.deepEqual(classic.suspended, { theme: "christmas", label: "Noël" })
  assert.equal(classic.nextTransition, active.nextTransition)
  const normal = view("2026-11-01T12:00:00Z")
  assert.equal(withClassicPreference(normal, "fr"), normal, "nothing to set aside")
  assert.equal(EDITION_COOKIE, "ps-edition")
  assert.equal(EDITION_CLASSIC, "classic")
})

/** WCAG contrast, as in appearance.test.mjs. */
function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

test("edition surfaces keep readable contrast with every palette the theme allows", () => {
  const css = readFileSync(new URL("../app/_components/editions/editions.css", import.meta.url), "utf8")
  const token = (edition, name) => {
    const block = css.match(new RegExp(`\\[data-edition-hero="${edition}"\\],\\s*\\[data-edition-featured="${edition}"\\] \\{([^}]+)\\}`))[1]
    return block.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))[1]
  }
  // Pâques: ivory surfaces, dark text, the palette accent as text colour.
  const ivory = token("aube", "ed-bg")
  assert.ok(contrast(token("aube", "ed-text"), ivory) >= 7, "text on ivory")
  assert.ok(contrast(token("aube", "ed-muted"), ivory) >= 4.5, "muted text on ivory")
  for (const key of THEMES.easter.palettes) assert.ok(contrast(PALETTES[key].accent, ivory) >= 4.5, `${key} accent on ivory`)
  // Noël and Nouvel An: light accent on the night and ink surfaces.
  for (const [edition, theme] of [["atelier", "christmas"], ["chapitre", "new-year"]]) {
    const bg = token(edition, "ed-bg")
    assert.ok(contrast(token(edition, "ed-text"), bg) >= 7, `${edition} text`)
    for (const key of THEMES[theme].palettes) assert.ok(contrast(PALETTES[key].accentLight, bg) >= 4.5, `${edition} ${key}`)
  }
})

test("edition ornaments are hidden by the visitor and only animate when motion is allowed", () => {
  const css = readFileSync(new URL("../app/_components/editions/editions.css", import.meta.url), "utf8")
  const base = readFileSync(new URL("../features/appearance/appearance.css", import.meta.url), "utf8")
  for (const [, selector] of css.matchAll(/^([^{}@/\n][^{}\n]*)\{[^}]*\banimation:/gm)) {
    assert.match(selector, /:root\[data-motion-active\]/, `animation outside motion-active: ${selector.trim()}`)
  }
  assert.match(base, /html\[data-decor-hidden\] :is\(\.event-badge, \.ed-ornaments\)/)
  assert.doesNotMatch(base, /\.event-decor-toggle \{/, "no floating control over the content")
})
