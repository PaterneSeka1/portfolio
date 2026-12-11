import { test } from "node:test"
import assert from "node:assert/strict"
import {
  publicationCheck,
  editorialState,
  snapshotRevision,
  revisionToData,
  withPendingRevision,
  needsDisclosure,
  sanitizeContexts,
  sanitizeParticipation,
} from "@/features/projects/domain/editorial.js"
import { toPublicProject } from "@/features/projects/server/public.js"
import { imageUrl, previewToken, verifyPreviewToken } from "@/features/media/server/access.js"
import { sniffType, checkSignature } from "@/features/media/server/storage.js"

process.env.SESSION_SECRET ??= "test-secret-for-unit-tests-only"

const base = {
  title: "RH VEDEM",
  summary: "Digitalisation complète de la gestion RH d'une entreprise.",
  category: "business",
  visibility: "public",
  technologies: ["Next.js"],
  contexts: ["personal"],
  caseStudy: { highlights: ["A", "B"] },
  en: { summary: "HR management" },
  imagesCount: 2,
}

test("a complete personal public project can be published", () => {
  const check = publicationCheck(base)
  assert.equal(check.ok, true)
  assert.deepEqual(check.warnings, [])
})

test("publication requires title, summary, category and technologies", () => {
  const check = publicationCheck({ ...base, title: "x", summary: "court", category: null, technologies: [] })
  assert.deepEqual(check.issues.map((i) => i.key), ["title", "summary", "category", "technologies"])
})

test("private, professional or organisation projects need an explicit confirmation", () => {
  for (const extra of [{ visibility: "private" }, { contexts: ["professional"] }, { organization: "ACME" }, { privateRepository: true }]) {
    assert.equal(needsDisclosure({ ...base, ...extra }), true)
    assert.ok(publicationCheck({ ...base, ...extra }).issues.some((i) => i.key === "disclosure"))
    assert.equal(publicationCheck({ ...base, ...extra, disclosureConfirmedAt: new Date() }).ok, true)
  }
})

test("a public page never links to a private repository", () => {
  const check = publicationCheck({ ...base, githubUrl: "https://github.com/acme/app/", privateRepoUrls: ["https://github.com/acme/app"], disclosureConfirmedAt: new Date() })
  assert.ok(check.issues.some((i) => i.key === "githubUrl"))
})

test("collaborative projects must describe the personal role", () => {
  assert.ok(publicationCheck({ ...base, participation: "team" }).issues.some((i) => i.key === "role"))
  assert.equal(publicationCheck({ ...base, participation: "team", caseStudy: { ...base.caseStudy, role: ["Backend NestJS"] } }).ok, true)
})

test("no screenshot is a warning, not a blocker (libraries, contributions)", () => {
  const check = publicationCheck({ ...base, imagesCount: 0 })
  assert.equal(check.ok, true)
  assert.ok(check.warnings.some((w) => w.key === "images"))
  assert.ok(!publicationCheck({ ...base, category: "ai", imagesCount: 0 }).warnings.some((w) => w.key === "images"))
})

test("editorial states are computed, ProjectStatus keeps three values", () => {
  assert.equal(editorialState({ ...base, status: "draft", origin: "github", revision: 0 }), "new")
  assert.equal(editorialState({ ...base, status: "draft", origin: "github", revision: 3 }), "ready")
  assert.equal(editorialState({ ...base, status: "draft", summary: "" }), "to_complete")
  assert.equal(editorialState({ ...base, status: "published" }), "published")
  assert.equal(editorialState({ ...base, status: "published", pendingRevision: {} }), "changes")
  assert.equal(editorialState({ ...base, status: "published", reviewReason: "Dépôt devenu privé" }), "changes")
  assert.equal(editorialState({ ...base, status: "archived" }), "archived")
})

test("revisions round-trip and overlay the live project without touching it", () => {
  const live = { ...base, id: "p1", status: "published", order: 3, periodStart: new Date("2024-01-01T00:00:00Z"), images: [1] }
  const snapshot = snapshotRevision({ ...live, title: "Nouveau titre" })
  assert.equal(snapshot.order, undefined, "display order is not part of a revision")
  assert.equal(typeof snapshot.periodStart, "string")
  const restored = revisionToData(snapshot)
  assert.ok(restored.periodStart instanceof Date)
  const preview = withPendingRevision({ ...live, pendingRevision: snapshot })
  assert.equal(preview.title, "Nouveau titre")
  assert.equal(preview.order, 3)
  assert.equal(live.title, "RH VEDEM", "live object unchanged")
})

test("contexts and participation are sanitised", () => {
  assert.deepEqual(sanitizeContexts(["scout", "hacker", "scout", "academic"]), ["scout", "academic"])
  assert.equal(sanitizeParticipation("team"), "team")
  assert.equal(sanitizeParticipation("owner"), null)
})

test("public projection hides organisation, hidden screenshots and internal fields", () => {
  const project = {
    ...base,
    organization: "Client confidentiel",
    showOrganization: false,
    showScreenshots: true,
    pendingRevision: { title: "brouillon secret" },
    images: [
      { id: "img1abcdefghij", url: "private:abc.webp", private: true, alt: "a" },
      { id: "img2abcdefghij", url: "/uploads/x.png", private: false, alt: "b" },
    ],
  }
  const view = toPublicProject(project)
  assert.equal(view.organization, null)
  assert.equal(view.pendingRevision, undefined)
  assert.equal(view.images[0].url, "/api/media/project/img1abcdefghij/p")
  assert.equal(view.images[1].url, "/uploads/x.png")
  assert.ok(!JSON.stringify(view).includes("private:"), "storage references never reach a page")
  assert.deepEqual(toPublicProject({ ...project, showScreenshots: false }).images, [])
  assert.equal(toPublicProject({ ...project, showOrganization: true }).organization, "Client confidentiel")
})

test("preview URLs of private media are signed and short-lived", () => {
  const url = imageUrl({ id: "img1abcdefghij", url: "private:abc.webp", private: true }, { preview: true })
  const token = url.split("/").pop()
  assert.notEqual(token, "p")
  assert.equal(verifyPreviewToken("img1abcdefghij", token), true)
  assert.equal(verifyPreviewToken("other", token), false)
  assert.equal(verifyPreviewToken("img1abcdefghij", previewToken("img1abcdefghij", Date.now() - 2 * 3600_000)), false)
})

test("uploads are checked against their real content", () => {
  const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex")
  assert.equal(sniffType(png), "image/png")
  assert.equal(sniffType(Buffer.from("ffd8ffe000104a464946", "hex")), "image/jpeg")
  assert.equal(sniffType(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>")), "image/svg+xml")
  assert.equal(checkSignature(png, "image/png"), null)
  assert.match(checkSignature(Buffer.from("<html><script>alert(1)</script>"), "image/png"), /non reconnu/)
  assert.match(checkSignature(png, "image/jpeg"), /ne correspond pas/)
})

test("orphan files: only old files referenced nowhere", async () => {
  const { findOrphans } = await import("@/features/media/server/storage.js")
  const now = Date.parse("2026-11-27T12:00:00Z")
  const old = "2026-11-20T00:00:00Z"
  const files = [
    { name: "a.webp", mtime: old, ref: "private:a.webp" },
    { name: "b.png", mtime: old, ref: "/uploads/b.png" },
    { name: "c.png", mtime: old, ref: "/uploads/c.png" },
    { name: "d.png", mtime: "2026-11-27T11:00:00Z", ref: "/uploads/d.png" },
  ]
  const refs = ["private:a.webp", null, JSON.stringify({ caseStudy: { solution: "voir /uploads/c.png" } })]
  assert.deepEqual(findOrphans(files, refs, { now }).map((f) => f.name), ["b.png"], "recent uploads and text references are kept")
})
