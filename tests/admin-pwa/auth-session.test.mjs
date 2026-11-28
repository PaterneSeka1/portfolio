import { test } from "node:test"
import assert from "node:assert/strict"
import { safeNext } from "../../lib/auth/safe-next.js"
import { isRevoked, sessionMaxAge, SESSION_LONG_MAX_AGE, SESSION_SHORT_MAX_AGE, createSessionToken, verifySessionToken } from "../../lib/auth/session.js"
import { isSameOriginRequest, endSessionResponse, SESSION_FREE_PATHS } from "../../lib/auth/logout.js"

test("safeNext: only administration paths are accepted after login", () => {
  for (const ok of ["/admin", "/admin/messages", "/admin/projets/abc?vue=detectes", "/admin/parametres#notifications"]) assert.equal(safeNext(ok), ok)
  for (const bad of [
    "https://evil.example/admin",
    "//evil.example/admin",
    "/\\evil.example",
    "/admin\\..\\evil",
    "/administration",
    "/adminevil",
    "/work/slug",
    "/admin/login",
    "/admin/login?next=/admin",
    "/admin/deconnexion",
    "/admin/session-terminee",
    "javascript:alert(1)",
    "/admin/\u0000x",
    "",
    null,
    undefined,
    42,
  ]) {
    assert.equal(safeNext(bad), "/admin", String(bad))
  }
})

test("session length: 12 h by default, 30 days with « Rester connecté », never unlimited", () => {
  assert.equal(sessionMaxAge(false), SESSION_SHORT_MAX_AGE)
  assert.equal(sessionMaxAge(true), SESSION_LONG_MAX_AGE)
  assert.equal(SESSION_SHORT_MAX_AGE, 12 * 3600)
  assert.equal(SESSION_LONG_MAX_AGE, 30 * 24 * 3600)
})

test("revocation: tokens issued before the revocation second are refused", () => {
  const revokedAt = new Date("2026-11-28T10:00:00.700Z")
  const revokedSec = Math.floor(revokedAt.getTime() / 1000)
  assert.equal(isRevoked(revokedSec - 1, revokedAt), true)
  assert.equal(isRevoked(revokedSec, revokedAt), false, "token re-issued right after a password change")
  assert.equal(isRevoked(revokedSec + 60, revokedAt), false)
  assert.equal(isRevoked(0, null), false)
})

test("JWT: carries the remember flag and expires as configured", async () => {
  process.env.SESSION_SECRET = "test-secret-for-unit-tests-only-0123456789"
  const now = Math.floor(Date.now() / 1000)
  const short = await verifySessionToken(await createSessionToken({ id: "u1", email: "a@b.c" }))
  const long = await verifySessionToken(await createSessionToken({ id: "u1", email: "a@b.c" }, { remember: true }))
  assert.equal(short.id, "u1")
  assert.equal(short.remember, false)
  assert.equal(long.remember, true)
  assert.ok(short.iat >= now - 1 && short.iat <= now + 1)
  assert.equal(await verifySessionToken("not-a-token"), null)
})

test("logout: cross-site POST refused, same-origin accepted", () => {
  const req = (headers) => ({ headers: new Headers(headers), url: "https://paterneseka.com/admin/deconnexion" })
  assert.equal(isSameOriginRequest(req({ host: "paterneseka.com", origin: "https://paterneseka.com" })), true)
  assert.equal(isSameOriginRequest(req({ host: "paterneseka.com", origin: "https://evil.example" })), false)
  assert.equal(isSameOriginRequest(req({ host: "paterneseka.com", "sec-fetch-site": "cross-site" })), false)
  assert.equal(isSameOriginRequest(req({ host: "paterneseka.com", origin: "null" })), false)
})

test("logout: 303 to the login, cookie removed, never cached", () => {
  const response = endSessionResponse({ url: "https://paterneseka.com/admin/deconnexion" }, "?logout=1")
  assert.equal(response.status, 303)
  assert.equal(response.headers.get("Location"), "/admin/login?logout=1")
  assert.equal(response.headers.get("Cache-Control"), "no-store")
  assert.match(response.headers.get("Set-Cookie"), /portfolio_session=; Path=\/; Max-Age=0; HttpOnly; SameSite=Lax/)
  assert.deepEqual(SESSION_FREE_PATHS, ["/admin/session-terminee", "/admin/deconnexion"])
})
