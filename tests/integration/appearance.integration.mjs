/**
 * Lot 4 against the disposable database (TEST_DATABASE_URL, see _guard.mjs):
 * server validation of events, public decision from stored configuration,
 * override expiry. Fictitious fixtures prefixed "zz-app-", removed at the end.
 */
import { integrationSkip } from "./_guard.mjs"
import { test, before, after } from "node:test"
import assert from "node:assert/strict"

const skip = integrationSkip
let prisma, service
let savedSettings = null

before(async () => {
  if (skip) return
  ;({ prisma } = await import("@/server/db/prisma.js"))
  service = await import("../../features/appearance/server/appearance.js")
  savedSettings = await prisma.appearanceSettings.findUnique({ where: { id: "site" } })
})

after(async () => {
  if (skip || !prisma) return
  await prisma.appearanceEvent.deleteMany({ where: { slug: { startsWith: "zz-app-" } } })
  if (savedSettings) {
    const { timezone, mode, overrideTheme, overrideEventId, overrideUntil } = savedSettings
    await prisma.appearanceSettings.update({ where: { id: "site" }, data: { timezone, mode, overrideTheme, overrideEventId, overrideUntil } })
  }
  service.resetAppearanceCache()
  await prisma.$disconnect()
})

const base = { slug: "zz-app-lancement", title: "Lancement fictif", status: "active", theme: "custom", priority: 50, intensity: "subtle", rule: { kind: "range", start: "2031-03-01T00:00", end: "2031-03-08T00:00" } }

test("events are validated on the server (rule, zone, registry options)", { skip }, async () => {
  assert.equal((await service.parseEventInput({ ...base, rule: { kind: "range", start: "2031-03-08T00:00", end: "2031-03-01T00:00" } })).ok, false)
  assert.equal((await service.parseEventInput({ ...base, timezone: "Mars/Olympus" })).ok, false)
  assert.equal((await service.parseEventInput({ ...base, theme: "javascript:alert(1)" })).ok, false)
  assert.equal((await service.parseEventInput({ ...base, palette: "url(evil)" })).ok, false)
  assert.equal((await service.parseEventInput({ ...base, illustration: "https://exemple-inconnu.test/x.png" })).ok, false, "only media library images")
  const parsed = await service.parseEventInput({ ...base, palette: "lagoon", scope: { particles: false, evil: true } })
  assert.equal(parsed.ok, true)
  // "edition" (seasonal staging of the home) is a zone of its own, on unless switched off.
  assert.deepEqual(parsed.data.scope, { banner: true, logo: true, particles: false, pattern: true, edition: true })
})

test("the public decision follows stored events and an expiring override", { skip }, async () => {
  const parsed = await service.parseEventInput({ ...base, palette: "lagoon" })
  await prisma.appearanceEvent.create({ data: parsed.data })
  await prisma.appearanceSettings.upsert({ where: { id: "site" }, update: { mode: "auto", timezone: "Africa/Abidjan", overrideTheme: null, overrideUntil: null }, create: { id: "site" } })
  service.resetAppearanceCache()

  const during = await service.getPublicAppearance("fr", Date.UTC(2031, 2, 3, 12))
  assert.equal(during.theme, "custom")
  assert.equal(during.palette, "lagoon")
  assert.equal(during.nextTransition, Date.UTC(2031, 2, 8))
  assert.equal((await service.getPublicAppearance("fr", Date.UTC(2031, 2, 8))).theme, "normal", "end excluded")

  await prisma.appearanceSettings.update({ where: { id: "site" }, data: { mode: "manual", overrideTheme: "easter", overrideUntil: new Date(Date.UTC(2031, 2, 4)) } })
  service.resetAppearanceCache()
  assert.equal((await service.getPublicAppearance("en", Date.UTC(2031, 2, 3))).theme, "easter")
  assert.equal((await service.getPublicAppearance("en", Date.UTC(2031, 2, 5))).theme, "custom", "override expired: calendar again")
  assert.equal(service.localToInstant("2031-03-04T10:00", "Africa/Abidjan"), Date.UTC(2031, 2, 4, 10))
})
