/**
 * Lot 1 against a disposable PostgreSQL database (TEST_DATABASE_URL, see
 * _guard.mjs): atomic revisions, pending screenshots, restoration after a
 * repository became private, shared rate limit, webhook lease and resumable
 * AI runs with simulated providers (no network). Fixtures are fictitious and
 * use the "zz-fiab-" prefix; they are removed at the end.
 */
import { integrationSkip } from "./_guard.mjs"
import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"

const skip = integrationSkip
const tag = `zz-fiab-${randomBytes(4).toString("hex")}`
let prisma, writes, rateLimit, webhooks, ai, editorial

const draft = (suffix, extra = {}) => ({
  title: `Projet fictif ${suffix}`,
  slug: `${tag}-${suffix}`,
  category: "website",
  visibility: "public",
  summary: "Résumé fictif.",
  technologies: ["Next.js"],
  ...extra,
})

before(async () => {
  if (skip) return
  ;({ prisma } = await import("@/server/db/prisma.js"))
  writes = await import("../../features/projects/server/project-writes.js")
  rateLimit = await import("@/server/security/rate-limit.js")
  webhooks = await import("@/features/github/server/webhooks.js")
  ai = await import("../../features/ai/server/project-ai.js")
  editorial = await import("@/features/projects/domain/editorial.js")
})

after(async () => {
  if (skip || !prisma) return
  await prisma.project.deleteMany({ where: { slug: { startsWith: tag } } })
  await prisma.gitHubRepository.deleteMany({ where: { githubId: { startsWith: tag } } })
  await prisma.rateLimitBucket.deleteMany({ where: { key: { startsWith: tag } } })
  await prisma.webhookDelivery.deleteMany({ where: { deliveryId: { startsWith: tag } } })
  await prisma.$disconnect()
})

test("two concurrent saves on the same revision: one succeeds, one conflicts", { skip }, async () => {
  const created = await writes.createProjectDraft(prisma, draft("cas"))
  const current = await prisma.project.findUnique({ where: { id: created.id } })
  const save = (summary) =>
    writes.saveProjectContent(prisma, current, { data: { summary }, display: {}, disclosureConfirmedAt: null, expected: current.revision })
  const results = await Promise.allSettled([save("Version A"), save("Version B")])
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1)
  const rejected = results.find((result) => result.status === "rejected")
  assert.ok(rejected.reason instanceof writes.RevisionConflictError)
  const stored = await prisma.project.findUnique({ where: { id: created.id } })
  assert.equal(stored.revision, current.revision + 1)
})

test("edits and screenshots of a published page stay pending until publication", { skip }, async () => {
  const created = await writes.createProjectDraft(prisma, draft("pending"))
  await prisma.projectImage.create({ data: { projectId: created.id, url: "/uploads/fictif-a.webp", alt: "A", order: 0, isLive: true } })
  const hidden = await prisma.projectImage.create({ data: { projectId: created.id, url: "/uploads/fictif-b.webp", alt: "B", order: 1, isLive: false } })
  await prisma.project.update({ where: { id: created.id }, data: { status: "published", publishedAt: new Date() } })
  const live = await prisma.project.findUnique({ where: { id: created.id }, include: { images: true } })

  const revision = await writes.saveProjectContent(prisma, live, { data: { summary: "Texte en attente" }, display: {}, disclosureConfirmedAt: null, expected: live.revision })
  await prisma.project.update({ where: { id: created.id }, data: { pendingImages: [{ id: hidden.id, alt: "B" }] } })

  const after = await prisma.project.findUnique({ where: { id: created.id }, include: { images: { where: { isLive: true } } } })
  assert.equal(after.revision, revision)
  assert.equal(after.summary, "Résumé fictif.", "public text unchanged")
  assert.deepEqual(after.images.map((image) => image.url), ["/uploads/fictif-a.webp"], "public screenshots unchanged")
  const preview = editorial.withPendingRevision(await prisma.project.findUnique({ where: { id: created.id }, include: { images: true } }))
  assert.equal(preview.summary, "Texte en attente")
  assert.deepEqual(preview.images.map((image) => image.url), ["/uploads/fictif-b.webp"])
})

test("restoring a version whose repository became private removes the link and keeps the page live", { skip }, async () => {
  const url = `https://github.com/fictif/${tag}`
  const created = await writes.createProjectDraft(prisma, draft("restore", { githubUrl: url }))
  const project = await prisma.project.findUnique({ where: { id: created.id }, include: { images: true } })
  await prisma.project.update({
    where: { id: created.id },
    data: { status: "published", publishedAt: new Date(), githubUrl: null, previousRevision: editorial.snapshotRevision({ ...project, summary: "Ancienne version" }) },
  })
  const repo = await prisma.gitHubRepository.create({
    data: { githubId: `${tag}-1`, name: "fictif", fullName: `fictif/${tag}`, ownerLogin: "fictif", ownerType: "User", htmlUrl: url, isPrivate: true },
  })
  await prisma.projectRepository.create({ data: { projectId: created.id, repositoryId: repo.id } })
  const before = await prisma.project.findUnique({ where: { id: created.id } })

  const result = await writes.restorePreviousRevision(prisma, created.id, before.revision)
  assert.equal(result.removedPrivateLink, true)
  const stored = await prisma.project.findUnique({ where: { id: created.id } })
  assert.equal(stored.status, "published")
  assert.equal(stored.summary, before.summary, "live page unchanged until publication")
  assert.equal(stored.pendingRevision.summary, "Ancienne version")
  assert.equal(stored.pendingRevision.githubUrl, null)
})

test("the shared rate limit counts atomically under concurrency", { skip }, async () => {
  const key = `${tag}-login`
  const counts = await Promise.all(Array.from({ length: 12 }, () => rateLimit.hit(key, 60_000, prisma)))
  assert.deepEqual(counts.map((entry) => entry.count).sort((a, b) => a - b), Array.from({ length: 12 }, (_, index) => index + 1))
  assert.equal((await rateLimit.peek(key, prisma)).count, 12)
})

test("a webhook delivery is processed by one worker; an expired lease can be taken over", { skip }, async () => {
  const deliveryId = `${tag}-delivery`
  const now = new Date()
  const claims = await Promise.all([1, 2, 3].map(() => webhooks.claimDelivery({ deliveryId, event: "push" }, { now, db: prisma })))
  assert.equal(claims.filter(Boolean).length, 1)
  const later = new Date(now.getTime() + webhooks.DELIVERY_LEASE_MS + 1000)
  assert.equal(await webhooks.claimDelivery({ deliveryId, event: "push" }, { now: later, db: prisma }), true)
  const stored = await prisma.webhookDelivery.findUnique({ where: { deliveryId } })
  assert.equal(stored.attempts, 2)
})

test("an AI run keeps its French result when the translation fails, then resumes", { skip }, async () => {
  process.env.GROQ_API_KEY ||= "cle-factice-de-test"
  const created = await writes.createProjectDraft(prisma, draft("ai", { summary: "" }))
  const repo = await prisma.gitHubRepository.create({
    data: { githubId: `${tag}-2`, name: "demo", fullName: `fictif/${tag}-demo`, ownerLogin: "fictif", ownerType: "User", htmlUrl: `https://github.com/fictif/${tag}-demo`, isPrivate: true, detectedStack: ["Prisma"] },
  })
  await prisma.projectRepository.create({ data: { projectId: created.id, repositoryId: repo.id, isPrimary: true, role: "main" } })

  await assert.rejects(ai.startProjectAiRun(created.id, created.revision), (error) => error.code === "consent_required")
  const run = await ai.startProjectAiRun(created.id, created.revision, { consentPrivate: true })
  const again = await ai.startProjectAiRun(created.id, created.revision, { consentPrivate: true })
  assert.equal(again.id, run.id, "no duplicate run on double click")

  const deps = {
    enrich: async (repository) => ({ repo: repository, sources: { readmeText: "README fictif", manifests: {} }, warning: null }),
    french: async () => ({ title: "Projet fictif IA", summary: "Résumé rédigé par le modèle simulé.", technologies: ["Next.js"], seoTitle: "", seoDescription: "", caseStudy: { role: "Rôle simulé" } }),
    english: async () => {
      throw new Error("délai dépassé (simulé)")
    },
  }
  let state = await ai.advanceProjectAiRun(run.id, { deps })
  assert.equal(state.status, "partial")
  assert.ok(state.resultFr)

  state = await ai.advanceProjectAiRun(run.id, { deps: { ...deps, english: async () => ({ title: "Fictional AI project", summary: "Summary.", caseStudy: {} }) } })
  assert.equal(state.status, "ready")

  const view = await ai.projectAiView(created.id)
  const summary = view.proposals.find((proposal) => proposal.key === "summary")
  assert.equal(summary.mode, "fill")
  assert.deepEqual(view.proposals.find((proposal) => proposal.key === "technologies").after, ["Next.js", "Prisma"])

  const result = await ai.applyProjectAiProposals(created.id, run.id, ["summary"], view.revision)
  const stored = await prisma.project.findUnique({ where: { id: created.id } })
  assert.equal(result.applied, 1)
  assert.equal(stored.summary, "Résumé rédigé par le modèle simulé.")
  assert.equal(stored.title, "Projet fictif ai", "unselected field untouched")
  await assert.rejects(ai.applyProjectAiProposals(created.id, run.id, ["title"], view.revision), writes.RevisionConflictError)
})
