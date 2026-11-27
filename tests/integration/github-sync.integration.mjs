/**
 * Integration test of the sync engine against a real PostgreSQL database and a
 * fake GitHub API (no network). Run with `npm run test:integration`; needs
 * DATABASE_URL pointing to a disposable local database (never production).
 * Fixtures use ids starting with 990 and are removed at the end.
 */
import "dotenv/config"
import { test, before, after } from "node:test"
import assert from "node:assert/strict"

const skip = !process.env.DATABASE_URL || /prod/i.test(process.env.DATABASE_URL) ? "DATABASE_URL de test absent" : false

let prisma, runSyncSlice, createGitHubClient
const ME = { id: 990001, login: "fixture-me" }
const json = (data, init = {}) =>
  new Response(JSON.stringify(data), { status: init.status ?? 200, headers: { "content-type": "application/json", ...(init.headers ?? {}) } })
const raw = (text, init = {}) => new Response(text, { status: init.status ?? 200, headers: { "content-type": "text/plain", ...(init.headers ?? {}) } })

/** Mutable fake GitHub state. */
const world = {
  repos: [],
  contributions: {},
  rateLimitOnce: false,
  calls: [],
}

const restRepo = (r) => ({
  id: r.id,
  node_id: `R_${r.id}`,
  name: r.name,
  full_name: `${r.owner}/${r.name}`,
  owner: { login: r.owner, id: r.ownerId, type: r.ownerType ?? "User" },
  description: r.description ?? null,
  homepage: r.homepage ?? null,
  html_url: `https://github.com/${r.owner}/${r.name}`,
  private: Boolean(r.private),
  fork: Boolean(r.fork),
  archived: false,
  default_branch: "main",
  language: "TypeScript",
  topics: r.topics ?? [],
  created_at: "2023-01-01T00:00:00Z",
  updated_at: "2024-01-01T00:00:00Z",
  pushed_at: r.pushedAt ?? "2024-01-01T00:00:00Z",
  ...(r.parent ? { parent: { id: r.parent.id, full_name: r.parent.fullName, default_branch: "main" } } : {}),
})
const graphRepo = (r) => ({
  id: `R_${r.id}`,
  databaseId: r.id,
  name: r.name,
  nameWithOwner: `${r.owner}/${r.name}`,
  url: `https://github.com/${r.owner}/${r.name}`,
  description: r.description ?? null,
  homepageUrl: r.homepage ?? null,
  isPrivate: Boolean(r.private),
  isFork: Boolean(r.fork),
  isArchived: false,
  createdAt: "2023-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
  pushedAt: "2024-01-01T00:00:00Z",
  owner: { login: r.owner, __typename: r.ownerType ?? "User" },
  repositoryTopics: { nodes: (r.topics ?? []).map((name) => ({ topic: { name } })) },
})

async function fakeFetch(url, init = {}) {
  const u = new URL(url)
  world.calls.push(`${init.method ?? "GET"} ${u.pathname}`)
  if (world.rateLimitOnce) {
    world.rateLimitOnce = false
    return json({ message: "API rate limit exceeded" }, { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 3600) } })
  }
  if (u.pathname === "/graphql") {
    const { query, variables } = JSON.parse(init.body)
    if (query.includes("contributionYears")) {
      return json({ data: { viewer: { databaseId: ME.id, login: ME.login, name: "Fixture", avatarUrl: null, contributionsCollection: { contributionYears: [2024, 2023] }, organizations: { nodes: [{ login: "fixture-org", databaseId: 990900 }] } } } })
    }
    const year = new Date(variables.from).getUTCFullYear()
    const c = world.contributions[year] ?? {}
    const by = (list, build) => (list ?? []).map(({ repo, ...rest }) => ({ repository: graphRepo(repo), contributions: build(rest) }))
    return json({
      data: {
        viewer: {
          contributionsCollection: {
            restrictedContributionsCount: c.restricted ?? 0,
            commitContributionsByRepository: by(c.commits, ({ count }) => ({ totalCount: 1, nodes: [{ occurredAt: `${year}-03-01T00:00:00Z`, commitCount: count }] })),
            pullRequestContributionsByRepository: by(c.prs, ({ merged }) => ({ totalCount: 1, nodes: [{ occurredAt: `${year}-05-01T00:00:00Z`, pullRequest: { number: 7, url: "https://github.com/x/y/pull/7", state: merged ? "MERGED" : "CLOSED", merged } }] })),
            pullRequestReviewContributionsByRepository: [],
            issueContributionsByRepository: [],
          },
        },
      },
    })
  }
  if (u.pathname === "/user/repos") {
    const page = Number(u.searchParams.get("page") ?? 1)
    const visible = world.repos.filter((r) => !r.hiddenFromList)
    const slice = visible.slice((page - 1) * 2, page * 2)
    const headers = page * 2 < visible.length ? { link: `<https://fake.github.test/user/repos?page=${page + 1}>; rel="next"` } : {}
    return json(slice.map(restRepo), { headers })
  }
  const byId = u.pathname.match(/^\/repositories\/(\d+)$/)
  if (byId) {
    const repo = world.repos.find((r) => String(r.id) === byId[1] && !r.deleted)
    return repo ? json(restRepo(repo)) : json({ message: "Not Found" }, { status: 404 })
  }
  const m = u.pathname.match(/^\/repos\/([^/]+)\/([^/]+)(\/.*)?$/)
  if (m) {
    const repo = world.repos.find((r) => r.owner === m[1] && r.name === m[2])
    if (!repo || repo.deleted) return json({ message: "Not Found" }, { status: 404 })
    const rest = m[3] ?? ""
    if (rest === "") return json(restRepo(repo))
    if (rest === "/readme") return raw(repo.readme ?? "# Title\n\nUne application qui permet la gestion des demandes de support des équipes.\n\n## Fonctionnalités\n- Tickets par e-mail\n- Tableau de bord", { headers: { etag: '"r1"' } })
    if (rest === "/contents/") return json([{ name: "package.json", type: "file" }, { name: ".env", type: "file" }])
    if (rest === "/contents/package.json") return raw(JSON.stringify({ dependencies: { next: "16", "@prisma/client": "7" } }))
    if (rest === "/contents/.env") throw new Error("SECURITY: .env must never be requested")
    if (rest === "/languages") return json({ TypeScript: 1000 })
    if (rest.startsWith("/contributors")) return json([{ login: ME.login }])
    return json({ message: "Not Found" }, { status: 404 })
  }
  if (u.pathname.includes("/compare/")) return json({ ahead_by: 0 })
  return json({ message: `unexpected ${u.pathname}` }, { status: 500 })
}

let account
const deps = (extra = {}) => ({
  clientFor: async () => createGitHubClient({ token: "fake", fetch: fakeFetch, sleep: async () => {}, baseUrl: "https://fake.github.test" }),
  ...extra,
})

async function syncToEnd(trigger = "manual", extra) {
  for (let i = 0; i < 200; i += 1) {
    const result = await runSyncSlice({ trigger, budgetMs: 1, deps: deps(extra) })
    if (result.done || result.reason) return result
  }
  throw new Error("sync did not finish")
}

async function cleanup() {
  await prisma.syncRun.deleteMany({ where: { OR: [{ accountId: account?.id }, { accountId: null, trigger: "test" }] } })
  await prisma.gitHubRepository.deleteMany({ where: { githubId: { startsWith: "990" } } })
  await prisma.gitHubAccount.deleteMany({ where: { githubId: String(ME.id) } })
  await prisma.project.deleteMany({ where: { slug: { startsWith: "zz-fixture" } } })
  await prisma.gitHubSyncState.updateMany({ where: { id: "github" }, data: { lockedUntil: null, lockOwner: null } })
}

before(async () => {
  if (skip) return
  ;({ prisma } = await import("../../lib/prisma.js"))
  ;({ runSyncSlice } = await import("../../lib/github/sync.js"))
  ;({ createGitHubClient } = await import("../../lib/github/client.js"))
  await cleanup()
  // No other run may be pending in the test database.
  await prisma.syncRun.updateMany({ where: { status: "running" }, data: { status: "failed" } })
  account = await prisma.gitHubAccount.create({ data: { githubId: String(ME.id), login: ME.login, authType: "personal_token", status: "active", isPrimary: false } })
  world.repos = [
    { id: 990101, name: "zz-fixture-ticket", owner: ME.login, ownerId: ME.id, description: "Plateforme de tickets pour les équipes support." },
    { id: 990102, name: "zz-fixture-org-tool", owner: "fixture-org", ownerId: 990900, ownerType: "Organization", private: true },
    { id: 990103, name: "zz-fixture-fork", owner: ME.login, ownerId: ME.id, fork: true, parent: { id: 990199, fullName: "upstream/lib" } },
    { id: 990104, name: "zz-fixture-linked", owner: ME.login, ownerId: ME.id, description: "Projet déjà présent dans le portfolio." },
  ]
  const external = { id: 990105, name: "zz-fixture-oss", owner: "someone", ownerId: 990777, hiddenFromList: true }
  world.repos.push(external)
  world.contributions = {
    2024: { commits: [{ repo: world.repos[0], count: 12 }], prs: [{ repo: external, merged: true }] },
    2023: { commits: [{ repo: world.repos[0], count: 3 }] },
  }
  await prisma.project.create({
    data: { slug: "zz-fixture-linked", title: "Fixture linked", category: "business", visibility: "public", summary: "Projet de test existant déjà publié.", technologies: ["Next.js"], ctaLabel: "x", ctaHref: "/contact", status: "published", githubUrl: `https://github.com/${ME.login}/zz-fixture-linked` },
  })
})

after(async () => {
  if (skip) return
  await cleanup()
  await prisma.$disconnect()
})

test("initial sync discovers, qualifies and links without publishing", { skip }, async () => {
  const result = await syncToEnd()
  assert.equal(result.done, true)
  assert.equal(result.run.status, "success", JSON.stringify(result.run.errors))

  const discoveries = await prisma.projectDiscovery.findMany({ where: { repository: { githubId: { startsWith: "9901" } } }, include: { repository: true } })
  const byName = Object.fromEntries(discoveries.map((d) => [d.repository.name, d]))
  assert.equal(byName["zz-fixture-ticket"].state, "new")
  assert.equal(byName["zz-fixture-ticket"].qualification, "personal")
  assert.equal(byName["zz-fixture-org-tool"].state, "candidate", "organisation access is not a contribution")
  assert.equal(byName["zz-fixture-org-tool"].qualification, "unproven")
  assert.equal(byName["zz-fixture-fork"], undefined, "plain forks are not proposed")
  assert.equal(byName["zz-fixture-oss"].qualification, "integrated", "external merged PR found through contributions")
  assert.equal(byName["zz-fixture-linked"].state, "linked", "certain URL match is linked")

  const commit = await prisma.gitHubContribution.findFirst({ where: { kind: "commit", repository: { githubId: "990101" } } })
  assert.equal(commit.count, 15, "commits of 2023 + 2024")
  const repo = await prisma.gitHubRepository.findUnique({ where: { githubId: "990101" } })
  assert.deepEqual(repo.detectedStack.slice(0, 2), ["Next.js", "Prisma"])
  assert.match(repo.readmeExcerpt, /gestion des demandes/)
  assert.ok(!world.calls.some((call) => call.includes(".env")), ".env is never requested")

  const project = await prisma.project.findUnique({ where: { slug: "zz-fixture-linked" } })
  assert.equal(project.status, "published")
  const drafts = await prisma.project.count({ where: { slug: { startsWith: "zz-fixture" } } })
  assert.equal(drafts, 1, "sync never creates project pages by itself")
})

test("re-running the sync is idempotent and keeps ignored repositories ignored", { skip }, async () => {
  const ticket = await prisma.projectDiscovery.findFirst({ where: { repository: { githubId: "990101" } } })
  await prisma.projectDiscovery.update({ where: { id: ticket.id }, data: { state: "ignored", ignoredAt: new Date() } })
  const counts = async () => ({
    repos: await prisma.gitHubRepository.count({ where: { githubId: { startsWith: "9901" } } }),
    discoveries: await prisma.projectDiscovery.count({ where: { repository: { githubId: { startsWith: "9901" } } } }),
    links: await prisma.projectRepository.count({ where: { repository: { githubId: { startsWith: "9901" } } } }),
  })
  const before = await counts()
  const result = await syncToEnd()
  assert.equal(result.run.status, "success")
  assert.deepEqual(await counts(), before)
  const commit = await prisma.gitHubContribution.findFirst({ where: { kind: "commit", repository: { githubId: "990101" } } })
  assert.equal(commit.count, 15, "no double counting")
  const again = await prisma.projectDiscovery.findUnique({ where: { id: ticket.id } })
  assert.equal(again.state, "ignored")
})

test("a repository made private loses its public link and is flagged", { skip }, async () => {
  world.repos.find((r) => r.id === 990104).private = true
  const result = await syncToEnd()
  assert.equal(result.done, true)
  const project = await prisma.project.findUnique({ where: { slug: "zz-fixture-linked" } })
  assert.equal(project.githubUrl, null)
  assert.match(project.reviewReason, /devenu privé/)
  assert.equal(project.status, "published", "editorial content is kept")
  const discovery = await prisma.projectDiscovery.findFirst({ where: { repository: { githubId: "990104" } } })
  assert.ok(discovery.changes.some((change) => change.field === "isPrivate"))
})

test("rate limits pause the run, which resumes from its checkpoint", { skip }, async () => {
  world.rateLimitOnce = true
  const first = await runSyncSlice({ trigger: "cron", budgetMs: 5_000, deps: deps() })
  assert.equal(first.done, false)
  assert.ok(first.run.progress.retryAt, "retry time recorded")
  const blocked = await runSyncSlice({ trigger: "cron", budgetMs: 5_000, deps: deps() })
  assert.equal(blocked.reason, "rate_limited")
  // Time passes (retry time reached): the same run resumes.
  await prisma.syncRun.update({ where: { id: first.run.id }, data: { cursor: { ...(await prisma.syncRun.findUnique({ where: { id: first.run.id } })).cursor, retryAt: null } } })
  const result = await syncToEnd("cron")
  assert.equal(result.run.id, first.run.id)
  assert.equal(result.done, true)
})

test("a deleted repository is marked lost, never deleted", { skip }, async () => {
  world.repos.find((r) => r.id === 990102).deleted = true
  world.repos.find((r) => r.id === 990102).hiddenFromList = true
  const result = await syncToEnd()
  assert.equal(result.done, true)
  const repo = await prisma.gitHubRepository.findUnique({ where: { githubId: "990102" } })
  assert.equal(repo.accessState, "lost")
})

test("concurrent slices: only one holds the lock", { skip }, async () => {
  const slow = { clientFor: async () => { await new Promise((r) => setTimeout(r, 150)); return deps().clientFor() } }
  const [a, b] = await Promise.all([
    runSyncSlice({ trigger: "manual", budgetMs: 400, deps: deps(slow) }),
    runSyncSlice({ trigger: "manual", budgetMs: 400, deps: deps(slow) }),
  ])
  assert.ok(a.busy || b.busy, "second slice reports busy")
  await syncToEnd()
})

test("webhooks: duplicate deliveries are processed once, a privatized repository loses its link", { skip }, async () => {
  const { processWebhook } = await import("../../lib/github/webhooks.js")
  // Re-link the fixture project to a public repository first.
  world.repos.find((r) => r.id === 990104).private = false
  await prisma.project.update({ where: { slug: "zz-fixture-linked" }, data: { githubUrl: `https://github.com/${ME.login}/zz-fixture-linked`, reviewReason: null } })
  await prisma.gitHubRepository.update({ where: { githubId: "990104" }, data: { isPrivate: false } })
  await prisma.projectDiscovery.updateMany({ where: { repository: { githubId: "990104" } }, data: { changes: [] } })

  const payload = { action: "privatized", repository: { ...restRepo({ ...world.repos.find((r) => r.id === 990104), private: true }) }, sender: { id: ME.id } }
  const deliveryId = `test-${Date.now()}`
  const first = await processWebhook({ deliveryId, event: "repository", payload })
  assert.equal(first.status, "processed")
  assert.equal(first.revalidate, true)
  const project = await prisma.project.findUnique({ where: { slug: "zz-fixture-linked" } })
  assert.equal(project.githubUrl, null)
  assert.match(project.reviewReason, /devenu privé/)

  const again = await processWebhook({ deliveryId, event: "repository", payload })
  assert.equal(again.status, "duplicate")

  const revoked = await processWebhook({ deliveryId: `${deliveryId}-r`, event: "github_app_authorization", payload: { action: "revoked", sender: { id: ME.id } } })
  assert.equal(revoked.status, "processed")
  const account = await prisma.gitHubAccount.findUnique({ where: { githubId: String(ME.id) } })
  assert.equal(account.status, "revoked")
  assert.equal(account.accessTokenEnc, null)
  await prisma.webhookDelivery.deleteMany({ where: { deliveryId: { startsWith: "test-" } } })
})
