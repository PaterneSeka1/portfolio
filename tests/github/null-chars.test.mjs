import { test } from "node:test"
import assert from "node:assert/strict"
import { stripNullChars } from "@/features/github/domain/normalize.js"

test("le caractère nul est retiré des chaînes, tableaux et objets imbriqués", () => {
  const date = new Date("2026-12-14T00:00:00Z")
  const out = stripNullChars({
    description: "a\u0000b",
    readmeFeatures: ["x\u0000", "y"],
    etags: { readme: "W/\"1\u0000\"" },
    pushedAt: date,
    stars: 3,
    homepage: null,
  })
  assert.deepEqual(out, {
    description: "ab",
    readmeFeatures: ["x", "y"],
    etags: { readme: "W/\"1\"" },
    pushedAt: date,
    stars: 3,
    homepage: null,
  })
  assert.equal(out.pushedAt, date)
})

test("une chaîne sans caractère nul est renvoyée telle quelle", () => {
  const value = "README normal"
  assert.equal(stripNullChars(value), value)
})
