import { test } from "node:test"
import assert from "node:assert/strict"
import { fitWithin, needsPreparation, fileKey, UPLOAD_MAX_BYTES, MAX_WIDTH } from "@/features/media/client/image-prep.js"
import { badgeCount } from "@/features/notifications/domain/badge.js"

test("image-prep: dimensions fit the caps and keep the ratio", () => {
  assert.deepEqual(fitWithin(4032, 3024), { width: MAX_WIDTH, height: 1920 })
  assert.deepEqual(fitWithin(1170, 2532), { width: 1170, height: 2532 }, "phone screenshot untouched")
  assert.deepEqual(fitWithin(1290, 8000), { width: 826, height: 5120 }, "very tall capture capped in height")
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 }, "never enlarged")
  assert.deepEqual(fitWithin(0, 0), { width: 0, height: 0 })
})

test("image-prep: only heavy or non-web images are converted on the device", () => {
  const f = (type, size) => ({ type, size, name: "x" })
  assert.equal(needsPreparation(f("image/png", 1_000_000)), false)
  assert.equal(needsPreparation(f("image/jpeg", UPLOAD_MAX_BYTES)), false)
  assert.equal(needsPreparation(f("image/jpeg", UPLOAD_MAX_BYTES + 1)), true, "heavy camera photo")
  assert.equal(needsPreparation(f("image/heic", 2_000_000)), true, "HEIC from an iPhone")
  assert.equal(needsPreparation(f("image/avif", 500_000)), true)
  assert.equal(needsPreparation(f("image/svg+xml", 9_000_000)), false, "SVG never rasterised")
  assert.equal(needsPreparation(f("application/pdf", 9_000_000)), false)
})

test("image-prep: the same file picked twice has the same key", () => {
  const a = { name: "IMG_1.jpg", size: 10, lastModified: 5 }
  assert.equal(fileKey(a), fileKey({ ...a }))
  assert.notEqual(fileKey(a), fileKey({ ...a, size: 11 }))
})

test("badge: real counts only, never negative", () => {
  assert.equal(badgeCount({ unread: 2, detected: 3 }), 5)
  assert.equal(badgeCount({ unread: -4, detected: 1 }), 1)
  assert.equal(badgeCount({}), 0)
  assert.equal(badgeCount({ unread: 5000 }), 999)
})
