/**
 * Lot 1 (fiabilité et confidentialité) : règles pures, sans base ni réseau.
 * Les fixtures sont fictives.
 */
import { test } from "node:test"
import assert from "node:assert/strict"
import { EventEmitter } from "node:events"
import { PassThrough } from "node:stream"

import { CHECKBOX_PRESENT, readCheckbox } from "@/shared/forms/form-fields.js"
import { TRANSLATION_SPECS, sanitizeTranslation } from "@/shared/i18n/translatable.js"
import { localize } from "@/shared/i18n/localize.js"
import { serializeJsonLd } from "@/shared/seo/json-ld.js"
import { isSessionRevoked } from "@/server/auth/session.js"
import { resolveApiUrl } from "@/features/github/server/client.js"
import { guardedLookup, isPublicAddress, safePublicFetch } from "@/server/http/safe-fetch.js"
import {
  effectiveImages,
  liveImageList,
  moveEntry,
  nextPendingImages,
  planImagePublication,
  referencedImageIds,
  reorderEntries,
} from "../features/projects/domain/revision-images.js"
import { checkSegments, MAX_CHARACTERS, MAX_SEGMENTS } from "../features/ai/server/translation.js"
import { applySelection, buildProposals, mergeTechnologies } from "../features/ai/domain/proposals.js"
import { planImport } from "../features/settings/domain/import-plan.js"

const form = (entries) => {
  const data = new FormData()
  for (const [key, value] of entries) data.append(key, value)
  return data
}

// ── ADM-01 : cases à cocher ─────────────────────────────────────────────────────

test("an unchecked toggle rendered in the form is read as false", () => {
  assert.equal(readCheckbox(form([[CHECKBOX_PRESENT, "showScreenshots"]]), "showScreenshots", true), false)
  assert.equal(readCheckbox(form([[CHECKBOX_PRESENT, "showScreenshots"], ["showScreenshots", "on"]]), "showScreenshots", false), true)
})

test("a toggle absent from the submitted form keeps the stored value", () => {
  assert.equal(readCheckbox(form([]), "showScreenshots", true), true)
  assert.equal(readCheckbox(form([[CHECKBOX_PRESENT, "featured"]]), "showScreenshots", false), false)
})

// ── S04 : seules les clés traduisibles sont fusionnées ───────────────────────

test("an imported translation cannot overwrite technical fields", () => {
  const project = { id: "p1", slug: "demo", title: "Démo", status: "draft", githubUrl: null, en: { title: "Demo", slug: "evil", status: "published", githubUrl: "https://github.com/x/private", caseStudy: { problem: "Problem", secret: "x" } } }
  const view = localize(project, "en", TRANSLATION_SPECS.project)
  assert.equal(view.title, "Demo")
  assert.equal(view.slug, "demo")
  assert.equal(view.status, "draft")
  assert.equal(view.githubUrl, null)
  const cleaned = sanitizeTranslation(project.en, TRANSLATION_SPECS.project)
  assert.equal("slug" in cleaned, false)
  assert.equal("status" in cleaned, false)
  assert.equal("secret" in (cleaned.caseStudy ?? {}), false)
})

// ── S05 : JSON-LD ────────────────────────────────────────────────────────────

test("JSON-LD cannot close its script tag and stays valid JSON", () => {
  const data = { name: "</script><script>alert(1)</script>", text: "a & b   c" }
  const out = serializeJsonLd(data)
  assert.equal(out.includes("</script"), false)
  assert.equal(out.includes("<"), false)
  assert.equal(out.includes(" "), false)
  assert.deepEqual(JSON.parse(out), data)
})

// ── S13 : révocation par version ─────────────────────────────────────────────

test("an old session issued in the same second as the revocation is refused", () => {
  const iat = Math.floor(Date.now() / 1000)
  const user = { sessionVersion: 3, sessionsRevokedAt: new Date(iat * 1000) }
  assert.equal(isSessionRevoked({ iat, version: 2 }, user), true)
  assert.equal(isSessionRevoked({ iat, version: 3 }, user), false)
})

test("a token without version is only accepted for an account never revoked", () => {
  assert.equal(isSessionRevoked({ iat: 100, version: null }, { sessionVersion: 0, sessionsRevokedAt: null }), false)
  assert.equal(isSessionRevoked({ iat: 100, version: null }, { sessionVersion: 1, sessionsRevokedAt: null }), true)
})

// ── S07 : URL de l'API GitHub ────────────────────────────────────────────────

test("GitHub API URLs keep the configured origin and base path", () => {
  assert.equal(resolveApiUrl("/user/repos?per_page=100", "https://api.github.com"), "https://api.github.com/user/repos?per_page=100")
  assert.equal(resolveApiUrl("repos/a/b", "https://ghe.example.com/api/v3"), "https://ghe.example.com/api/v3/repos/a/b")
  assert.equal(resolveApiUrl("https://ghe.example.com/api/v3/user?page=2", "https://ghe.example.com/api/v3"), "https://ghe.example.com/api/v3/user?page=2")
  assert.equal(resolveApiUrl("https://evil.example/user", "https://api.github.com"), null)
  assert.equal(resolveApiUrl("https://ghe.example.com/other/user", "https://ghe.example.com/api/v3"), null)
  assert.equal(resolveApiUrl("https://user:pw@api.github.com/user", "https://api.github.com"), null)
})

// ── S06 : SSRF ───────────────────────────────────────────────────────────────

test("only globally routable addresses are public", () => {
  for (const ip of ["93.184.216.34", "1.1.1.1", "2606:4700:4700::1111"]) assert.equal(isPublicAddress(ip), true, ip)
  for (const ip of ["127.0.0.1", "10.0.0.8", "172.16.3.4", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "2001:db8::1", "not-an-ip"]) {
    assert.equal(isPublicAddress(ip), false, ip)
  }
})

test("DNS resolution to a private address is blocked, public one is pinned", async () => {
  const resolve = (addresses) => (host, options, callback) => callback(null, addresses)
  const blocked = await new Promise((done) => guardedLookup(resolve([{ address: "93.184.216.34", family: 4 }, { address: "10.0.0.1", family: 4 }]))("site.example", {}, (error) => done(error)))
  assert.equal(blocked?.code, "EBLOCKED")
  const pinned = await new Promise((done) => guardedLookup(resolve([{ address: "93.184.216.34", family: 4 }]))("site.example", {}, (error, address) => done({ error, address })))
  assert.equal(pinned.error, null)
  assert.equal(pinned.address, "93.184.216.34")
})

/** Fake https.request answering from a queue of responses. */
function fakeRequest(responses, seen = []) {
  return (options, callback) => {
    seen.push(options)
    const req = new EventEmitter()
    req.end = () => {
      const next = responses.shift()
      const res = new PassThrough()
      res.statusCode = next.status
      res.headers = next.headers ?? {}
      res.on("close", () => req.emit("close"))
      callback(res)
      if (next.chunks) {
        let index = 0
        const pump = () => {
          if (res.destroyed) return
          if (index >= next.chunks) return res.end()
          res.write("x".repeat(100_000))
          index += 1
          setImmediate(pump)
        }
        pump()
      } else res.end(next.body ?? "")
    }
    req.destroy = (error) => {
      if (error) req.emit("error", error)
      req.emit("close")
    }
    return req
  }
}

test("a 2 M characters page is cut at the byte limit while streaming", async () => {
  const result = await safePublicFetch("https://demo-portfolio-fictif.com/", {
    maxBytes: 50_000,
    timeoutMs: 2000,
    request: fakeRequest([{ status: 200, headers: { "content-type": "text/html" }, chunks: 20 }]),
  })
  assert.equal(result.truncated, true)
  assert.equal(result.body.length, 50_000)
})

test("a redirect towards a private address is refused", async () => {
  const seen = []
  const result = await safePublicFetch("https://demo-portfolio-fictif.com/", {
    timeoutMs: 2000,
    request: fakeRequest([{ status: 302, headers: { location: "https://127.0.0.1/admin" } }], seen),
  })
  assert.equal(result, null)
  assert.equal(seen.length, 1, "the private target is never requested")
  assert.equal(typeof seen[0].lookup, "function", "DNS lookup is guarded")
})

// ── S01 : captures liées à une révision ──────────────────────────────────────

const rows = [
  { id: "a", url: "/a.webp", alt: "A", caption: null, device: "desktop", order: 0, isLive: true },
  { id: "b", url: "/b.webp", alt: "B", caption: null, device: "mobile", order: 1, isLive: true },
  { id: "c", url: "/c.webp", alt: "C", caption: null, device: null, order: 2, isLive: false },
]

test("hidden rows are never part of the live list", () => {
  assert.deepEqual(liveImageList(rows).map((entry) => entry.id), ["a", "b"])
  assert.deepEqual(effectiveImages(rows, null).map((row) => row.id), ["a", "b"])
})

test("pending selection changes the preview, never the live rows", () => {
  const project = { images: rows, pendingImages: null }
  const pending = nextPendingImages(project, (list) => [...list, { id: "c", alt: "C" }])
  assert.deepEqual(effectiveImages(rows, pending).map((row) => row.id), ["a", "b", "c"])
  assert.deepEqual(liveImageList(rows).map((entry) => entry.id), ["a", "b"])
  assert.deepEqual(moveEntry(pending, "c", "cover").map((entry) => entry.id), ["c", "a", "b"])
  assert.equal(reorderEntries(pending, ["a", "b"]), null)
})

test("publication keeps rows of the previous version hidden instead of deleting them", () => {
  const plan = planImagePublication(rows, [{ id: "c", alt: "C", caption: null, device: null }], referencedImageIds([{ id: "a" }]))
  assert.deepEqual(plan.updates.map((update) => [update.id, update.data.isLive, update.data.order]), [["c", true, 0]])
  assert.deepEqual(plan.retire, ["a"])
  assert.deepEqual(plan.remove.map((row) => row.id), ["b"])
})

// ── ADM-02 : traduction bornée ───────────────────────────────────────────────

test("translation requests are bounded", () => {
  assert.equal(checkSegments(["Bonjour"]), null)
  assert.match(checkSegments([]), /Aucun texte/)
  assert.match(checkSegments(Array(MAX_SEGMENTS + 1).fill("a")), /Trop de champs/)
  assert.match(checkSegments(["a".repeat(MAX_CHARACTERS + 1)]), /Trop de texte/)
  assert.match(checkSegments([42]), /invalides/)
})

// ── ADM-07 : propositions IA champ par champ ─────────────────────────────────

test("verified technologies survive when the model omits them", () => {
  assert.deepEqual(mergeTechnologies(["Prisma", "Next.js"], ["next.js", "React"]), ["next.js", "React", "Prisma"])
})

test("filling an empty field and replacing a written one are distinguished", () => {
  const current = { title: "Mon titre", summary: "", technologies: ["Next.js"], caseStudy: { problem: "Écrit à la main" }, en: null }
  const fr = { title: "Autre titre", summary: "Résumé proposé", technologies: ["React"], caseStudy: { problem: "Proposé", role: "Rôle proposé" } }
  const proposals = buildProposals(current, { fr, en: { title: "Title", caseStudy: {} } }, { verifiedStack: ["Prisma"] })
  const byKey = Object.fromEntries(proposals.map((proposal) => [proposal.key, proposal]))
  assert.equal(byKey.title.mode, "replace")
  assert.equal(byKey.summary.mode, "fill")
  assert.equal(byKey["caseStudy.problem"].mode, "replace")
  assert.equal(byKey["caseStudy.role"].check, true, "role claims must be checked")
  assert.deepEqual(byKey.technologies.after, ["React", "Next.js", "Prisma"])
  const patch = applySelection(current, proposals, ["summary", "caseStudy.role", "en.title"])
  assert.deepEqual(Object.keys(patch).sort(), ["caseStudy", "en", "summary"])
  assert.equal(patch.caseStudy.problem, "Écrit à la main", "unselected field untouched")
  assert.equal(patch.caseStudy.role, "Rôle proposé")
  assert.equal(patch.en.title, "Title")
})

// ── S10 : import vérifié avant application ────────────────────────────────

test("unknown formats and foreign files are refused", () => {
  assert.equal(planImport({ format: 9, projects: [] }).ok, false)
  assert.equal(planImport({ hello: "world" }).ok, false)
  assert.equal(planImport(null).ok, false)
})

test("the import plan counts incoming items against current ones", () => {
  const plan = planImport({ format: 2, skills: [{ name: "Fictif", category: "frontend", level: 3, order: 0 }] }, { currentCounts: { skills: 7 } })
  const skills = plan.summary.find((entry) => entry.key === "skills")
  assert.ok(skills, JSON.stringify(plan.errors))
  assert.equal(skills.current, 7)
})
