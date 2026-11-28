/**
 * Web Push server pipeline against the LOCAL database (never production):
 * VAPID signing, payload encryption and a real request to the push service
 * with a fake FCM token, then the cleanup of the invalid subscription.
 * No real device receives anything. Run: npm run test:integration
 */
import "dotenv/config"
import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import { createECDH, randomBytes } from "node:crypto"

const LOCAL = /@(127\.0\.0\.1|localhost):/.test(process.env.DATABASE_URL ?? "")
let prisma, notify, isPushConfigured
const ENDPOINT = `https://fcm.googleapis.com/fcm/send/ps-admin-integration-${randomBytes(6).toString("hex")}`

before(async () => {
  if (!LOCAL) return
  ;({ prisma } = await import("../../lib/prisma.js"))
  ;({ notify, isPushConfigured } = await import("../../lib/push/send.js"))
})

after(async () => {
  if (!prisma) return
  await prisma.pushSubscription.deleteMany({ where: { endpoint: { startsWith: "https://fcm.googleapis.com/fcm/send/ps-admin-integration-" } } })
  await prisma.$disconnect()
})

test("notify() is a silent no-op without VAPID keys", { skip: !LOCAL && "local database required" }, async () => {
  const saved = process.env.VAPID_PRIVATE_KEY
  delete process.env.VAPID_PRIVATE_KEY
  try {
    assert.deepEqual(await notify("message.new", { count: 1 }), { skipped: true, sent: 0, removed: 0, failed: 0 })
  } finally {
    process.env.VAPID_PRIVATE_KEY = saved
  }
})

test("invalid subscription: real push service rejects it and the row is cleaned", { skip: (!LOCAL && "local database required") || (!process.env.VAPID_PRIVATE_KEY && "VAPID keys required") }, async () => {
  assert.ok(isPushConfigured())
  const ecdh = createECDH("prime256v1")
  ecdh.generateKeys()
  await prisma.pushSubscription.create({
    data: { endpoint: ENDPOINT, p256dh: ecdh.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url"), categories: ["messages"], label: "Test d'intégration" },
  })
  const result = await notify("test", {}, { endpoint: ENDPOINT })
  assert.equal(result.skipped, false)
  assert.equal(result.sent, 0, "a fake token is never accepted")
  const row = await prisma.pushSubscription.findUnique({ where: { endpoint: ENDPOINT } })
  if (result.removed) assert.equal(row, null, "404/410: subscription removed")
  else {
    // Network unreachable or other status: failure recorded, kept until MAX_FAILURES.
    assert.equal(result.failed, 1)
    assert.equal(row.failures, 1)
    assert.ok(row.lastError)
  }
})
