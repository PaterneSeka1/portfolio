import { test } from "node:test"
import assert from "node:assert/strict"
import { isAllowedPushEndpoint, parseSubscription, cleanCategories, cleanLabel } from "@/features/notifications/domain/endpoint.js"
import { PUSH_EVENTS, buildPayload } from "@/features/notifications/domain/messages.js"
import { githubEventsFromRun } from "@/features/notifications/server/github-events.js"

test("push endpoints: known push services only (SSRF protection)", () => {
  for (const ok of [
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://web.push.apple.com/QGx",
    "https://updates.push.services.mozilla.com/wpush/v2/x",
    "https://wns2-par02p.notify.windows.com/w/?token=x",
  ]) assert.equal(isAllowedPushEndpoint(ok), true, ok)
  for (const bad of [
    "http://fcm.googleapis.com/fcm/send/abc",
    "https://169.254.169.254/latest/meta-data",
    "https://localhost/push",
    "https://googleapis.com.evil.example/x",
    "https://evilgoogleapis.com/x",
    "https://.googleapis.com/x",
    "https://user:pass@fcm.googleapis.com/x",
    "https://fcm.googleapis.com:8443/x",
    "javascript:alert(1)",
    "",
    null,
  ]) assert.equal(isAllowedPushEndpoint(bad), false, String(bad))
})

test("push subscription JSON is validated", () => {
  const keys = { p256dh: "B".repeat(87), auth: "a".repeat(22) }
  assert.deepEqual(parseSubscription({ endpoint: "https://fcm.googleapis.com/fcm/send/x", keys }), { endpoint: "https://fcm.googleapis.com/fcm/send/x", ...keys })
  assert.ok(parseSubscription({ endpoint: "https://evil.example/x", keys }).error)
  assert.ok(parseSubscription({ endpoint: "https://fcm.googleapis.com/x", keys: { p256dh: "<script>", auth: "x" } }).error)
  assert.ok(parseSubscription(null).error)
})

test("categories and device labels are sanitised", () => {
  assert.deepEqual(cleanCategories(["github", "evil", "messages", "github"]), ["messages", "github"])
  assert.deepEqual(cleanCategories("messages"), [])
  assert.equal(cleanLabel("Android · Chrome (app)"), "Android · Chrome (app)")
  assert.equal(cleanLabel("<img src=x onerror=alert(1)>"), "img srcx onerroralert(1)", "no markup characters left")
  assert.equal(cleanLabel("x".repeat(80)).length, 40)
  assert.equal(cleanLabel(""), null)
})

test("notification texts are generic: no name, e-mail, repository or URL outside /admin", () => {
  const sensitive = { count: 3, name: "Jean Dupont", email: "jean@client.ci", repository: "secret-client-repo", message: "Contrat confidentiel" }
  for (const event of Object.keys(PUSH_EVENTS)) {
    const payload = buildPayload(event, sensitive, 4)
    const text = JSON.stringify(payload)
    assert.doesNotMatch(text, /Jean|Dupont|client\.ci|secret-client|Contrat|@/, event)
    assert.match(payload.url, /^\/admin(\/|\?|#|$)/, event)
    assert.equal(payload.title, "PS Admin")
    assert.ok(payload.body.length < 120)
    assert.equal(payload.badge, 4)
    assert.ok(/^[a-z-]+$/.test(payload.tag), event)
  }
  assert.equal(buildPayload("message.new", { count: 1 }).body, "Un nouveau message est disponible.")
  assert.equal(buildPayload("message.new", { count: 3 }).body, "3 nouveaux messages sont disponibles.")
  assert.equal(buildPayload("github.projects", { count: 1 }).body, "Un nouveau projet GitHub a été détecté.")
  assert.equal(buildPayload("github.sync_issue").body, "Une synchronisation nécessite votre attention.")
  assert.throws(() => buildPayload("nope"))
})

test("GitHub run → grouped events from counters only, nothing for an empty run", () => {
  assert.deepEqual(githubEventsFromRun({ status: "success", counters: {}, errors: [] }), [])
  assert.deepEqual(githubEventsFromRun(null), [])
  assert.deepEqual(githubEventsFromRun({ status: "success", counters: { discoveriesNew: 2, candidatesNew: 1, autoLinked: 4 }, errors: [] }), [
    ["github.projects", { count: 2 }],
    ["github.collaborations", { count: 1 }],
  ])
  assert.deepEqual(githubEventsFromRun({ status: "partial", counters: {}, errors: [{ scope: "Étape enrich" }] }), [["github.sync_issue", {}]])
  assert.deepEqual(githubEventsFromRun({ status: "partial", counters: {}, errors: [{ scope: "Compte octocat" }] }), [["github.account", {}]])
})
