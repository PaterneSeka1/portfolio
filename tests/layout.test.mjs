import { test } from "node:test"
import assert from "node:assert/strict"
import { BENTO_CLASS, bentoSpans } from "@/shared/ui/bento-layout.js"

const rows = (spans) => {
  let sum = 0
  for (const span of spans) {
    sum += span
    if (sum > 6) return false
    if (sum === 6) sum = 0
  }
  return sum === 0
}

test("bentoSpans always fills complete 6-column rows", () => {
  for (let count = 0; count <= 20; count++) {
    const spans = bentoSpans(count)
    assert.equal(spans.length, count)
    assert.ok(rows(spans), `count ${count}: ${spans}`)
    for (const span of spans) assert.ok(BENTO_CLASS[span], `class for ${span}`)
  }
})

test("bentoSpans follows the editorial pattern", () => {
  assert.deepEqual(bentoSpans(8), [4, 2, 2, 2, 2, 3, 3, 6])
  assert.deepEqual(bentoSpans(5, [3, 3, 2, 2, 2]), [3, 3, 2, 2, 2])
  assert.deepEqual(bentoSpans(1), [6])
  assert.deepEqual(bentoSpans(4), [4, 2, 3, 3])
})

test("Motion Lab is closed in production unless flagged and signed in", async () => {
  const { isMotionLabEnabled } = await import("@/shared/motion/lab-access.js")
  assert.equal(isMotionLabEnabled({ nodeEnv: "development" }), true)
  assert.equal(isMotionLabEnabled({ nodeEnv: "production" }), false)
  assert.equal(isMotionLabEnabled({ nodeEnv: "production", flag: "1" }), false, "flag alone is not enough")
  assert.equal(isMotionLabEnabled({ nodeEnv: "production", hasSession: true }), false, "session alone is not enough")
  assert.equal(isMotionLabEnabled({ nodeEnv: "production", flag: "1", hasSession: true }), true)
  assert.equal(isMotionLabEnabled({ nodeEnv: "production", flag: "true", hasSession: true }), false)
})
