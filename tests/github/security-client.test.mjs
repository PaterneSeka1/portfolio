import { test } from "node:test"
import assert from "node:assert/strict"
import crypto from "node:crypto"
import {
  parseKeyRing,
  encryptSecret,
  decryptSecret,
  secretKeyId,
  verifyWebhookSignature,
  createPkcePair,
  signValue,
  verifySignedValue,
  safeEqual,
} from "@/server/security/crypto.js"
import { createGitHubClient, parseLinkHeader, RateLimitError, AuthError, GitHubError } from "@/features/github/server/client.js"

const key = () => crypto.randomBytes(32).toString("base64")

test("tokens are encrypted with the first key and readable during a rotation", () => {
  const oldRing = parseKeyRing(`k1:${key()}`)
  const secret = "ghu_exampletoken123"
  const encrypted = encryptSecret(secret, oldRing)
  assert.ok(!encrypted.includes(secret))
  assert.equal(secretKeyId(encrypted), "k1")
  const rotated = [...parseKeyRing(`k2:${key()}`), ...oldRing]
  assert.equal(decryptSecret(encrypted, rotated), secret, "old key still decrypts")
  assert.equal(secretKeyId(encryptSecret(secret, rotated)), "k2", "new key encrypts")
  assert.throws(() => decryptSecret(encrypted, parseKeyRing(`k9:${key()}`)), /absente du trousseau/)
})

test("tampered ciphertexts are rejected", () => {
  const ring = parseKeyRing(`k1:${key()}`)
  const parts = encryptSecret("secret", ring).split(":")
  parts[4] = Buffer.from("other").toString("base64")
  assert.throws(() => decryptSecret(parts.join(":"), ring))
})

test("key ring validation", () => {
  assert.deepEqual(parseKeyRing(""), [])
  assert.throws(() => parseKeyRing("k1:short"), /32 octets/)
  assert.throws(() => parseKeyRing("nokey"), /format/)
  assert.throws(() => encryptSecret("x", []), /non défini|n'est pas défini/)
})

test("webhook signatures use HMAC-SHA256 on the raw body", () => {
  const body = '{"action":"publicized"}'
  const secret = "webhook-secret"
  const signature = "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex")
  assert.equal(verifyWebhookSignature(body, signature, secret), true)
  assert.equal(verifyWebhookSignature(body + " ", signature, secret), false, "any byte change fails")
  assert.equal(verifyWebhookSignature(body, signature, "other"), false)
  assert.equal(verifyWebhookSignature(body, "sha1=abc", secret), false)
  assert.equal(verifyWebhookSignature(body, signature, ""), false, "no secret, no trust")
  assert.equal(safeEqual("a", "ab"), false)
})

test("PKCE pair follows RFC 7636 (S256)", () => {
  const { verifier, challenge } = createPkcePair()
  assert.ok(verifier.length >= 43 && verifier.length <= 128)
  assert.equal(challenge, crypto.createHash("sha256").update(verifier).digest("base64url"))
})

test("signed values expire", () => {
  const now = Date.now()
  const token = signValue("image-1", "s3cret", 60, now)
  assert.equal(verifySignedValue("image-1", token, "s3cret", now), true)
  assert.equal(verifySignedValue("image-2", token, "s3cret", now), false)
  assert.equal(verifySignedValue("image-1", token, "s3cret", now + 61_000), false)
})

/* ---------- HTTP client ---------- */

const response = (status, body, headers = {}) =>
  new Response(body === null ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } })

function fakeFetch(sequence) {
  const calls = []
  const fn = async (url, init) => {
    calls.push({ url, init })
    const next = sequence.shift()
    if (next instanceof Error) throw next
    return typeof next === "function" ? next(url, init) : next
  }
  fn.calls = calls
  return fn
}
const noSleep = async () => {}

test("parseLinkHeader", () => {
  assert.deepEqual(parseLinkHeader('<https://api.github.com/x?page=2>; rel="next", <https://api.github.com/x?page=5>; rel="last"'), {
    next: "https://api.github.com/x?page=2",
    last: "https://api.github.com/x?page=5",
  })
})

test("retries 5xx and network errors with backoff, sends auth server side", async () => {
  const fetch = fakeFetch([new TypeError("fetch failed"), response(502, {}), response(200, { ok: true })])
  const client = createGitHubClient({ token: "tok", fetch, sleep: noSleep })
  const result = await client.request("/user")
  assert.deepEqual(result.data, { ok: true })
  assert.equal(fetch.calls.length, 3)
  assert.equal(fetch.calls[0].init.headers.Authorization, "Bearer tok")
})

test("paginates with Link headers", async () => {
  const fetch = fakeFetch([
    response(200, [1, 2], { link: '<https://api.github.com/r?page=2>; rel="next"' }),
    response(200, [3]),
  ])
  const client = createGitHubClient({ token: "t", fetch, sleep: noSleep })
  const { items, nextUrl } = await client.paginate("/r")
  assert.deepEqual(items, [1, 2, 3])
  assert.equal(nextUrl, null)
})

test("conditional requests return notModified on 304", async () => {
  const fetch = fakeFetch([new Response(null, { status: 304 })])
  const client = createGitHubClient({ token: "t", fetch, sleep: noSleep })
  const result = await client.request("/repos/a/b/readme", { etag: '"abc"' })
  assert.equal(result.notModified, true)
  assert.equal(fetch.calls[0].init.headers["If-None-Match"], '"abc"')
})

test("short secondary rate limits are waited, long primary ones stop the sync", async () => {
  let waited = 0
  const sleep = async (ms) => {
    waited += ms
  }
  const fetch = fakeFetch([response(429, {}, { "retry-after": "2" }), response(200, { ok: 1 })])
  await createGitHubClient({ token: "t", fetch, sleep }).request("/x")
  assert.ok(waited >= 2000)

  const reset = Math.floor(Date.now() / 1000) + 3600
  const limited = fakeFetch([response(403, { message: "rate limit" }, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(reset) })])
  await assert.rejects(createGitHubClient({ token: "t", fetch: limited, sleep: noSleep }).request("/x"), (error) => {
    assert.ok(error instanceof RateLimitError)
    assert.ok(error.retryAt >= reset * 1000)
    return true
  })
})

test("401 is an AuthError, 404 can be tolerated, errors never contain the token", async () => {
  await assert.rejects(createGitHubClient({ token: "secret-token", fetch: fakeFetch([response(401, {})]), sleep: noSleep }).request("/x"), AuthError)
  const result = await createGitHubClient({ token: "t", fetch: fakeFetch([response(404, {})]), sleep: noSleep }).request("/x", { allow404: true })
  assert.equal(result.status, 404)
  await assert.rejects(
    createGitHubClient({ token: "secret-token", fetch: fakeFetch([response(422, { message: "bad" })]), sleep: noSleep }).request("/x"),
    (error) => error instanceof GitHubError && !error.message.includes("secret-token")
  )
})

test("refuses URLs outside the GitHub API (no SSRF through pagination links)", async () => {
  const client = createGitHubClient({ token: "t", fetch: fakeFetch([]), sleep: noSleep })
  await assert.rejects(client.request("https://evil.example.com/x"), /inattendue/)
})

test("GraphQL partial data is kept, rate limit errors are typed", async () => {
  const partial = fakeFetch([response(200, { data: { viewer: { login: "me" } }, errors: [{ type: "FORBIDDEN", message: "no access" }] })])
  const result = await createGitHubClient({ token: "t", fetch: partial, sleep: noSleep }).graphql("query{viewer{login}}")
  assert.equal(result.data.viewer.login, "me")
  const limited = fakeFetch([response(200, { errors: [{ type: "RATE_LIMITED", message: "x" }] })])
  await assert.rejects(createGitHubClient({ token: "t", fetch: limited, sleep: noSleep }).graphql("query{x}"), RateLimitError)
})

test("raw README and manifests are returned as text, JSON responses are parsed", async () => {
  const reply = (body, type) => async () => new Response(body, { status: 200, headers: { "content-type": type } })
  const readme = await createGitHubClient({ token: "t", fetch: reply("# Nikola Tesla\nAcadémie", "application/vnd.github.raw+json; charset=utf-8") })
    .request("/repos/a/b/readme", { accept: "application/vnd.github.raw+json" })
  assert.equal(readme.data, "# Nikola Tesla\nAcadémie")
  const manifest = await createGitHubClient({ token: "t", fetch: reply('{"name":"x"}', "application/vnd.github.raw+json") }).request("/repos/a/b/contents/package.json")
  assert.equal(typeof manifest.data, "string", "a raw manifest stays text (parsed later by the stack detector)")
  const meta = await createGitHubClient({ token: "t", fetch: reply('{"full_name":"a/b"}', "application/json; charset=utf-8") }).request("/repos/a/b")
  assert.deepEqual(meta.data, { full_name: "a/b" })
})
