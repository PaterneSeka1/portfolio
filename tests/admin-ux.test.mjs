import { test } from "node:test"
import assert from "node:assert/strict"
import { countFields, sectionStatus } from "@/features/projects/domain/section-status.js"

test("sectionStatus: invalid wins, then empty, then required, then all fields", () => {
  assert.equal(sectionStatus({ total: 3, filled: 3, invalid: 1 }), "error")
  assert.equal(sectionStatus({ total: 3, filled: 0 }), "empty")
  assert.equal(sectionStatus({ total: 3, filled: 1, required: 2, requiredFilled: 1 }), "progress")
  assert.equal(sectionStatus({ total: 5, filled: 2, required: 2, requiredFilled: 2 }), "complete")
  assert.equal(sectionStatus({ total: 4, filled: 3 }), "progress")
  assert.equal(sectionStatus({ total: 4, filled: 4 }), "complete")
  assert.equal(sectionStatus({ total: 0, filled: 0 }), null)
})

test("countFields ignores lone switches and always-filled selects", () => {
  const counts = countFields([
    { name: "title", type: "text", value: "RH VEDEM", required: true },
    { name: "summary", type: "textarea", value: "  ", required: true },
    { name: "category", type: "select", value: "business", hasEmptyOption: false },
    { name: "participation", type: "select", value: "", hasEmptyOption: true },
    { name: "featured", type: "checkbox", checked: true },
  ])
  assert.deepEqual(counts, { total: 3, filled: 1, required: 2, requiredFilled: 1, invalid: 0 })
  assert.equal(sectionStatus(counts), "progress")
})

test("countFields treats checkboxes sharing a name as one group", () => {
  const counts = countFields([
    { name: "contexts", type: "checkbox", checked: false },
    { name: "contexts", type: "checkbox", checked: true },
    { name: "contexts", type: "checkbox", checked: false },
  ])
  assert.deepEqual(counts, { total: 1, filled: 1, required: 0, requiredFilled: 0, invalid: 0 })
})

test("countFields counts fields flagged invalid", () => {
  const counts = countFields([{ name: "slug", type: "text", value: "x", required: true, invalid: true }])
  assert.equal(sectionStatus(counts), "error")
})

test("remoteImageProps keeps the optimiser only for the configured storage host", async () => {
  const { remoteImageProps } = await import("@/features/media/domain/media-url.js")
  const previous = process.env.NEXT_PUBLIC_IMAGE_HOST
  process.env.NEXT_PUBLIC_IMAGE_HOST = "storage.example.test"
  try {
    assert.deepEqual(remoteImageProps("https://storage.example.test/uploads/a.jpg"), {})
    assert.deepEqual(remoteImageProps("https://elsewhere.example/uploads/a.jpg"), { unoptimized: true })
    assert.deepEqual(remoteImageProps("/logo-ps.png"), {})
    delete process.env.NEXT_PUBLIC_IMAGE_HOST
    assert.deepEqual(remoteImageProps("https://storage.example.test/uploads/a.jpg"), { unoptimized: true })
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_IMAGE_HOST
    else process.env.NEXT_PUBLIC_IMAGE_HOST = previous
  }
})

test("an export with an SEO description over the recommended length stays importable, with a warning", async () => {
  const { planImport } = await import("@/features/settings/domain/import-plan.js")
  const long = "x".repeat(180)
  const plan = planImport({ format: 2, skills: [], settings: { seoTitle: "Titre", seoDescription: long } })
  assert.equal(plan.ok, true, plan.errors.join(" "))
  assert.equal(plan.data.settings.seoDescription, long)
  assert.ok(plan.warnings.some((warning) => warning.includes("180 caractères")))
  const tooLong = planImport({ format: 2, skills: [], settings: { seoDescription: "x".repeat(501) } })
  assert.equal(tooLong.ok, false)
})

test("structured lists keep the stored format: one item per line, round trip with lines()", async () => {
  const { serializeItems, moveItem, insertItems, cleanItem } = await import("@/shared/forms/list-items.js")
  const { parseField, formatField } = await import("@/shared/forms/form-fields.js")
  const stored = ["Centraliser les dossiers RH", "Réduire les saisies en double"]
  const texts = parseField("lines", formatField("lines", stored))
  assert.deepEqual(texts, stored)
  assert.equal(serializeItems(["  a ", "", "b\nc", "   "]), "a\nb c")
  assert.deepEqual(parseField("lines", serializeItems(texts)), stored)
  assert.equal(cleanItem("x\r\ny"), "x y")
  assert.deepEqual(moveItem(["a", "b", "c"], 2, -1), ["a", "c", "b"])
  const list = ["a"]
  assert.equal(moveItem(list, 0, -1), list)
  assert.deepEqual(insertItems(["a", "", "d"], 1, ["b", "c"], true), ["a", "b", "c", "d"])
  assert.deepEqual(insertItems(["a", "d"], 0, ["b"]), ["a", "b", "d"])
})
