/**
 * GitHub sync engine: resumable, idempotent, never publishes anything.
 *
 * A run is split into small steps executed within a time budget (one HTTP
 * request = one slice). The cursor of the run is saved after every step, so
 * an interrupted run (timeout, deploy, rate limit) resumes where it stopped:
 *   identity -> repositories (page by page) -> contributions (year by year)
 *   -> enrich (repo by repo) -> reconcile (chunks) -> done.
 * A row lock (GitHubSyncState.lockedUntil) prevents concurrent slices.
 * A partial run never deletes nor hides repositories it could not fetch.
 */
import { randomUUID } from "node:crypto";
import { prisma } from "@/server/db/prisma";
import { AuthError, RateLimitError } from "./client.js";
import { clientForAccount, markAccountError } from "./accounts.js";
import { fetchContributionsForYear, fetchRepositoryById, fetchRepositoryDetails, fetchRepositoryPage, fetchViewer } from "./discovery.js";
import { diffRepository, mergeChanges, stripNullChars } from "../domain/normalize.js";
import { extractReadme } from "../domain/readme.js";
import { detectStack } from "../domain/stack.js";
import { mergeContributionWindows, qualifyRepository } from "../domain/qualify.js";
import { matchExistingProject } from "../domain/prefill.js";

export const SYNC_STATE_ID = "github";
const LOCK_MS = 90_000;
const ENRICH_LIMIT_PER_RUN = 150;
const RECONCILE_CHUNK = 100;
const LOST_CHECK_LIMIT = 25;

const STORED_REPO_FIELDS = [
  "nodeId", "name", "fullName", "ownerLogin", "ownerType", "ownerGithubId", "description", "homepage", "htmlUrl",
  "isPrivate", "isFork", "parentFullName", "parentGithubId", "isArchived", "defaultBranch", "primaryLanguage",
  "topics", "license", "ghCreatedAt", "ghUpdatedAt", "ghPushedAt",
];
// Fields that GraphQL does not return: never overwrite a known value with null.
const KEEP_IF_NULL = new Set(["ownerGithubId", "nodeId", "defaultBranch", "license", "parentGithubId"]);

export async function getSyncState() {
  return prisma.gitHubSyncState.upsert({ where: { id: SYNC_STATE_ID }, update: {}, create: { id: SYNC_STATE_ID } });
}

/**
 * Lease of the sync (audit ADM-09). Renewing requires still being the owner;
 * a fresh acquisition increments `lockGeneration`. A slice whose renewal fails
 * lost its lease and must stop writing immediately.
 */
async function acquireLock(owner) {
  await getSyncState();
  const now = new Date();
  const until = new Date(now.getTime() + LOCK_MS);
  const renewed = await prisma.gitHubSyncState.updateMany({
    where: { id: SYNC_STATE_ID, lockOwner: owner, lockedUntil: { gte: now } },
    data: { lockedUntil: until },
  });
  if (renewed.count === 1) return true;
  const result = await prisma.gitHubSyncState.updateMany({
    where: { id: SYNC_STATE_ID, OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }] },
    data: { lockedUntil: until, lockOwner: owner, lockGeneration: { increment: 1 } },
  });
  return result.count === 1;
}

/** True while the run is still running and nobody asked to stop it. */
async function stillWanted(runId) {
  const current = await prisma.syncRun.findUnique({ where: { id: runId }, select: { status: true, cancelRequestedAt: true } });
  return current?.status === "running" && !current.cancelRequestedAt;
}

function releaseLock(owner) {
  return prisma.gitHubSyncState.updateMany({ where: { id: SYNC_STATE_ID, lockOwner: owner }, data: { lockedUntil: null, lockOwner: null } });
}

const pushError = (cursor, error, scope) => {
  cursor.errors = [...(cursor.errors ?? []), { scope, message: String(error?.message ?? error).slice(0, 300), at: new Date().toISOString() }].slice(-30);
};
const bump = (cursor, key, by = 1) => {
  cursor.counters[key] = (cursor.counters[key] ?? 0) + by;
};

/* ------------------------------------------------------------------------ */
/* Repository and contribution persistence (idempotent)                      */
/* ------------------------------------------------------------------------ */

function repoData(fresh) {
  const data = {};
  for (const field of STORED_REPO_FIELDS) {
    if (!(field in fresh)) continue;
    if (KEEP_IF_NULL.has(field) && (fresh[field] === null || fresh[field] === undefined)) continue;
    data[field] = fresh[field];
  }
  return stripNullChars(data);
}

const normalizeUrl = (url) => String(url ?? "").toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\.git$/, "").replace(/\/+$/, "");

/**
 * Applies presentation changes of a linked repository: recorded as suggestions,
 * except a repository that became private, whose public link is removed at once.
 */
export async function applyLinkedChanges(stored, changes, now, cursor) {
  const links = await prisma.projectRepository.findMany({
    where: { repositoryId: stored.id },
    include: { project: { select: { id: true, githubUrl: true, status: true, title: true } } },
  });
  if (!links.length) return;

  const discovery = await prisma.projectDiscovery.findUnique({ where: { repositoryId: stored.id } });
  // Suggestions the admin chose to ignore for good are not proposed again (protective ones still apply below).
  const dismissed = new Set(discovery?.dismissedFields ?? []);
  const merged = mergeChanges(discovery?.changes ?? [], changes.filter((change) => !dismissed.has(change.field)));
  await prisma.projectDiscovery.upsert({
    where: { repositoryId: stored.id },
    update: { changes: merged, state: "linked" },
    create: { repositoryId: stored.id, state: "linked", qualification: "personal", reasons: [], changes: merged },
  });
  bump(cursor, "changes", changes.length);

  const madePrivate = changes.find((change) => change.field === "isPrivate" && change.after === true);
  const removed = changes.find((change) => change.field === "accessState" && change.after !== "accessible");
  for (const link of links) {
    const data = {};
    const urls = [stored.htmlUrl, ...(stored.previousNames ?? []).map((name) => `https://github.com/${name}`)].map(normalizeUrl);
    if (madePrivate) {
      if (link.project.githubUrl && urls.includes(normalizeUrl(link.project.githubUrl))) data.githubUrl = null;
      data.reviewReason = `Le dépôt ${stored.fullName} est devenu privé : son lien public a été retiré. Vérifiez que la fiche ne contient pas d'informations confidentielles.`;
    } else if (removed) {
      data.reviewReason = `Le dépôt ${stored.fullName} n'est plus accessible (supprimé, transféré ou accès retiré).`;
    }
    if (Object.keys(data).length) {
      await prisma.project.update({ where: { id: link.project.id }, data });
      cursor.revalidate = true;
      bump(cursor, "projectsFlagged");
    }
  }
  void now;
}

export async function upsertRepository(fresh, cursor, now = new Date()) {
  const stored = await prisma.gitHubRepository.findUnique({ where: { githubId: fresh.githubId } });
  const data = repoData(fresh);
  if (!stored) {
    const created = await prisma.gitHubRepository.create({
      data: { githubId: fresh.githubId, ...data, lastSeenAt: now, needsEnrich: true },
    });
    bump(cursor, "repositoriesNew");
    return created;
  }
  const changes = diffRepository(stored, { ...stored, ...data });
  if (stored.accessState !== "accessible") changes.push({ field: "accessState", before: stored.accessState, after: "accessible", at: now.toISOString() });
  if (data.fullName && data.fullName !== stored.fullName) data.previousNames = [...new Set([...(stored.previousNames ?? []), stored.fullName])];
  const pushedLater = data.ghPushedAt && (!stored.enrichedAt || new Date(data.ghPushedAt) > stored.enrichedAt);
  const updated = await prisma.gitHubRepository.update({
    where: { id: stored.id },
    data: { ...data, lastSeenAt: now, accessState: "accessible", ...(pushedLater ? { needsEnrich: true } : {}) },
  });
  if (changes.length) await applyLinkedChanges(updated, changes, now, cursor);
  return updated;
}

/** Contribution rows keep one window per year in evidence.years: re-running a year never double counts. */
export async function upsertContribution({ accountId, repositoryId, kind, bucket, count, firstAt, lastAt, evidence }) {
  const where = { accountId_repositoryId_kind: { accountId, repositoryId, kind } };
  const existing = await prisma.gitHubContribution.findUnique({ where });
  const years = { ...(existing?.evidence?.years ?? {}) };
  years[bucket] = { count, firstAt: firstAt ? new Date(firstAt).toISOString() : null, lastAt: lastAt ? new Date(lastAt).toISOString() : null };
  const windows = Object.values(years);
  const total = windows.reduce((sum, w) => sum + (w.count ?? 0), 0);
  const firsts = windows.map((w) => w.firstAt).filter(Boolean).map((d) => new Date(d).getTime());
  const lasts = windows.map((w) => w.lastAt).filter(Boolean).map((d) => new Date(d).getTime());
  const prs = [...(existing?.evidence?.pullRequests ?? []), ...(evidence?.pullRequests ?? [])];
  const pullRequests = [...new Map(prs.map((pr) => [pr.url, pr])).values()].slice(0, 10);
  const data = {
    count: total,
    firstAt: firsts.length ? new Date(Math.min(...firsts)) : null,
    lastAt: lasts.length ? new Date(Math.max(...lasts)) : null,
    evidence: { years, ...(pullRequests.length ? { pullRequests } : {}) },
    fetchedAt: new Date(),
  };
  return prisma.gitHubContribution.upsert({ where, update: data, create: { accountId, repositoryId, kind, ...data } });
}

/* ------------------------------------------------------------------------ */
/* Steps                                                                     */
/* ------------------------------------------------------------------------ */

async function stepIdentity(run, cursor, account, deps) {
  const client = await deps.clientFor(account.id);
  const viewer = await fetchViewer(client);
  if (viewer.githubId !== account.githubId) {
    throw new AuthError("Le jeton ne correspond plus au compte GitHub enregistré : reconnectez-le.");
  }
  await prisma.gitHubAccount.update({
    where: { id: account.id },
    data: { login: viewer.login, name: viewer.name, avatarUrl: viewer.avatarUrl, organizations: viewer.organizations, status: "active", lastError: null },
  });
  cursor.years = viewer.years;
  cursor.yearIndex = 0;
  cursor.repoUrl = null;
  cursor.phase = "repositories";
}

async function stepRepositories(run, cursor, account, deps) {
  const client = await deps.clientFor(account.id);
  const { repos, nextUrl } = await fetchRepositoryPage(client, cursor.repoUrl ?? undefined);
  for (const fresh of repos) {
    const repo = await upsertRepository(fresh, cursor, deps.now());
    bump(cursor, "repositoriesSeen");
    const owned = fresh.ownerGithubId ? fresh.ownerGithubId === account.githubId : fresh.ownerLogin.toLowerCase() === account.login.toLowerCase();
    await upsertContribution({ accountId: account.id, repositoryId: repo.id, kind: owned ? "owner" : "access", bucket: "all", count: 1, firstAt: null, lastAt: null });
  }
  cursor.repoUrl = nextUrl;
  if (!nextUrl) {
    cursor.reposComplete = { ...(cursor.reposComplete ?? {}), [account.id]: true };
    cursor.phase = "contributions";
  }
}

async function stepContributions(run, cursor, account, deps) {
  const year = cursor.years?.[cursor.yearIndex ?? 0];
  if (year === undefined) {
    cursor.phase = "next_account";
    return;
  }
  const client = await deps.clientFor(account.id);
  const result = await fetchContributionsForYear(client, year, deps.now());
  const ids = new Map();
  for (const fresh of result.repos) {
    const repo = await upsertRepository(fresh, cursor, deps.now());
    ids.set(fresh.githubId, repo.id);
  }
  // Absent kinds for this year are reset to zero so a re-run reflects GitHub exactly.
  for (const entry of result.entries) {
    const repositoryId = ids.get(entry.githubId);
    if (!repositoryId) continue;
    await upsertContribution({ accountId: account.id, repositoryId, kind: entry.kind, bucket: String(year), count: entry.count, firstAt: entry.firstAt, lastAt: entry.lastAt, evidence: entry.evidence });
  }
  bump(cursor, "contributionYears");
  if (result.restricted) bump(cursor, "restrictedContributions", result.restricted);
  if (result.truncated) cursor.truncated = true;
  cursor.yearIndex = (cursor.yearIndex ?? 0) + 1;
  if (cursor.yearIndex >= (cursor.years?.length ?? 0)) cursor.phase = "next_account";
}

async function buildEnrichQueue() {
  const repos = await prisma.gitHubRepository.findMany({
    where: {
      needsEnrich: true,
      accessState: "accessible",
      OR: [{ discovery: null }, { discovery: { state: { not: "ignored" } } }],
    },
    orderBy: [{ ghPushedAt: "desc" }],
    take: ENRICH_LIMIT_PER_RUN,
    select: { id: true, contributions: { select: { kind: true } } },
  });
  // Repositories with real evidence first; access-only ones are enriched last.
  const strong = (repo) => repo.contributions.some((c) => c.kind !== "access");
  return [...repos.filter(strong), ...repos.filter((repo) => !strong(repo))].map((repo) => repo.id);
}

async function stepEnrich(run, cursor, deps) {
  if (!cursor.enrichQueue) cursor.enrichQueue = await buildEnrichQueue();
  const repositoryId = cursor.enrichQueue.shift();
  if (!repositoryId) {
    cursor.phase = "reconcile";
    cursor.reconcileOffset = 0;
    return;
  }
  const repo = await prisma.gitHubRepository.findUnique({ where: { id: repositoryId } });
  if (!repo) return;
  const accountIds = cursor.accounts;
  let details = null;
  for (const accountId of accountIds) {
    try {
      const client = await deps.clientFor(accountId);
      details = await fetchRepositoryDetails(client, repo);
      if (!details.gone) break;
    } catch (error) {
      if (error instanceof RateLimitError) throw error;
      if (error instanceof AuthError) continue;
      pushError(cursor, error, `Analyse de ${repo.fullName}`);
      details = null;
      break;
    }
  }
  if (!details) {
    await prisma.gitHubRepository.update({ where: { id: repo.id }, data: { needsEnrich: false } });
    return;
  }
  if (details.gone) {
    // 404 with every connection: unreachable now (deleted or access removed). Data kept.
    await prisma.gitHubRepository.update({ where: { id: repo.id }, data: { needsEnrich: false } });
    return;
  }
  const data = { needsEnrich: false, enrichedAt: deps.now(), etags: details.etags ?? repo.etags ?? undefined };
  if (details.fresh) Object.assign(data, repoData(details.fresh));
  if (details.readme !== undefined) {
    const readme = details.readme ? stripNullChars(extractReadme(details.readme)) : { excerpt: null, features: [], language: null };
    data.readmeExcerpt = readme.excerpt;
    data.readmeFeatures = readme.features;
    data.readmeLanguage = readme.language;
  }
  if (details.languages) data.languages = details.languages;
  const { stack, layers } = detectStack(details.files ?? {}, { languages: details.languages, primaryLanguage: details.fresh?.primaryLanguage ?? repo.primaryLanguage });
  data.detectedStack = stack;
  data.stackLayers = layers;
  data.contributorsCount = details.contributorsCount;
  data.forkAheadBy = details.aheadBy;
  const changes = diffRepository(repo, { ...repo, ...data }, deps.now());
  const updated = await prisma.gitHubRepository.update({ where: { id: repo.id }, data });
  if (changes.length && repo.enrichedAt) await applyLinkedChanges(updated, changes, deps.now(), cursor);
  bump(cursor, "enriched");
}

/** Repositories not returned by a complete run are checked by id before being marked as lost. */
async function checkLostRepositories(run, cursor, deps) {
  const complete = cursor.accounts.every((id) => cursor.reposComplete?.[id]);
  if (!complete || cursor.lostChecked) return;
  cursor.lostChecked = true;
  const missing = await prisma.gitHubRepository.findMany({
    where: { accessState: "accessible", lastSeenAt: { lt: new Date(run.startedAt) } },
    take: LOST_CHECK_LIMIT,
  });
  for (const repo of missing) {
    let fresh = null;
    let reachable = false;
    for (const accountId of cursor.accounts) {
      try {
        const client = await deps.clientFor(accountId);
        fresh = await fetchRepositoryById(client, repo.githubId);
        if (fresh) {
          reachable = true;
          break;
        }
      } catch (error) {
        if (error instanceof RateLimitError) throw error;
      }
    }
    if (reachable) await upsertRepository(fresh, cursor, deps.now()); // renamed / transferred: same id
    else {
      const updated = await prisma.gitHubRepository.update({ where: { id: repo.id }, data: { accessState: "lost" } });
      await applyLinkedChanges(updated, [{ field: "accessState", before: "accessible", after: "lost", at: deps.now().toISOString() }], deps.now(), cursor);
      bump(cursor, "repositoriesLost");
    }
  }
}

async function stepReconcile(run, cursor, deps) {
  if (cursor.reconcileOffset === 0) await checkLostRepositories(run, cursor, deps);
  const [accounts, state, projects] = await Promise.all([
    prisma.gitHubAccount.findMany({ select: { id: true, githubId: true, login: true } }),
    getSyncState(),
    prisma.project.findMany({ select: { id: true, slug: true, title: true, githubUrl: true, publicUrl: true, repositories: { select: { isPrimary: true } } } }),
  ]);
  const repos = await prisma.gitHubRepository.findMany({
    orderBy: { createdAt: "asc" },
    skip: cursor.reconcileOffset,
    take: RECONCILE_CHUNK,
    include: { contributions: true, discovery: true, projects: { select: { projectId: true } } },
  });
  if (!repos.length) {
    cursor.phase = "done";
    return;
  }

  for (const repo of repos) {
    const windows = mergeContributionWindows(repo.contributions.filter((c) => !["owner", "access"].includes(c.kind)));
    let contributedToParent = false;
    if (repo.isFork && repo.parentGithubId) {
      const parent = await prisma.gitHubRepository.findUnique({ where: { githubId: repo.parentGithubId }, include: { contributions: { select: { kind: true } } } });
      contributedToParent = Boolean(parent?.contributions.some((c) => c.kind.startsWith("pull_request") || c.kind === "commit"));
    }
    const result = qualifyRepository({ repo, accounts, contributions: windows, fork: { aheadBy: repo.forkAheadBy, contributedToParent }, contributorsCount: repo.contributorsCount });
    const reasons = [...result.reasons];
    if (repo.accessState !== "accessible") reasons.push({ code: "lost", text: "Dépôt plus accessible avec vos connexions : les informations enregistrées sont conservées." });
    const linked = repo.projects.length > 0;
    const common = { qualification: result.qualification, score: result.score, reasons, forkKind: result.forkKind };

    if (repo.discovery) {
      let nextState = repo.discovery.state;
      if (linked) nextState = "linked";
      else if (nextState === "linked") nextState = "new"; // link removed by hand
      else if (nextState === "candidate" && result.state === "new") nextState = "new"; // evidence got stronger
      await prisma.projectDiscovery.update({ where: { id: repo.discovery.id }, data: { ...common, state: nextState } });
      continue;
    }

    // Plain forks are not proposed at all unless the admin asked for them.
    if (result.forkKind === "fork_only" && !state.includeForks) continue;

    const match = linked ? { certain: null, suggested: null } : matchExistingProject(repo, projects);
    if (match.certain) {
      const target = projects.find((project) => project.id === match.certain);
      await prisma.$transaction([
        prisma.projectRepository.create({
          data: { projectId: match.certain, repositoryId: repo.id, role: "main", isPrimary: !target.repositories.some((r) => r.isPrimary), linkedBy: "auto" },
        }),
        prisma.projectDiscovery.create({ data: { repositoryId: repo.id, state: "linked", ...common } }),
      ]);
      target.repositories.push({ isPrimary: true });
      bump(cursor, "autoLinked");
    } else {
      await prisma.projectDiscovery.create({
        data: { repositoryId: repo.id, state: linked ? "linked" : result.state, suggestedProjectId: match.suggested, ...common },
      });
      if (!linked) bump(cursor, result.state === "new" ? "discoveriesNew" : "candidatesNew");
    }
  }
  cursor.reconcileOffset += repos.length;
  if (repos.length < RECONCILE_CHUNK) cursor.phase = "done";
}

/* ------------------------------------------------------------------------ */
/* Orchestration                                                             */
/* ------------------------------------------------------------------------ */

function publicRun(run) {
  if (!run) return null;
  const cursor = run.cursor ?? {};
  return {
    id: run.id,
    status: run.status,
    phase: run.phase,
    trigger: run.trigger,
    startedAt: run.startedAt,
    finishedAt: run.finishedAt,
    counters: run.counters ?? {},
    errors: run.errors ?? [],
    progress: {
      accounts: cursor.accounts?.length ?? 0,
      accountIndex: cursor.accountIndex ?? 0,
      years: cursor.years?.length ?? 0,
      yearIndex: cursor.yearIndex ?? 0,
      enrichLeft: cursor.enrichQueue?.length ?? null,
      retryAt: cursor.retryAt ?? null,
      truncated: Boolean(cursor.truncated),
    },
  };
}

export async function getLatestRun() {
  return publicRun(await prisma.syncRun.findFirst({ orderBy: { startedAt: "desc" } }));
}

async function startRun(trigger, now) {
  const accounts = await prisma.gitHubAccount.findMany({ where: { status: "active" }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }], select: { id: true } });
  if (!accounts.length) return null;
  return prisma.syncRun.create({
    data: {
      trigger,
      accountId: accounts[0].id,
      phase: "identity",
      cursor: { accounts: accounts.map((a) => a.id), accountIndex: 0, phase: "identity", counters: {}, errors: [] },
      counters: {},
      startedAt: now,
      heartbeatAt: now,
    },
  });
}

/**
 * Runs the sync for at most `budgetMs`, resuming the current run if any.
 * @returns {Promise<{ run: object|null, done: boolean, busy?: boolean, reason?: string }>}
 */
export async function runSyncSlice({ trigger = "manual", budgetMs = 20_000, deps: injected = {} } = {}) {
  const deps = {
    clientFor: (id) => clientForAccount(id),
    now: () => new Date(),
    revalidate: null,
    // PS Admin push notifications (generic texts, counters only): docs/admin-pwa.
    onFinished: (finishedRun) => import("@/features/notifications/server/github-events.js").then((module) => module.notifyGitHubRun(finishedRun)),
    ...injected,
  };
  const started = Date.now();
  const now = deps.now();

  // The lock is taken before looking for / creating the run: two concurrent
  // slices can never create two runs nor work on the same one.
  const owner = randomUUID();
  if (!(await acquireLock(owner))) {
    const current = await prisma.syncRun.findFirst({ where: { status: "running" }, orderBy: { startedAt: "desc" } });
    return { run: publicRun(current), done: false, busy: true };
  }

  // A run interrupted without heartbeat (timeout, deploy) is simply resumed: its cursor is intact.
  let run = await prisma.syncRun.findFirst({ where: { status: "running" }, orderBy: { startedAt: "desc" } });
  if (run?.cursor?.retryAt && new Date(run.cursor.retryAt) > now) {
    await releaseLock(owner);
    return { run: publicRun(run), done: false, reason: "rate_limited" };
  }
  if (!run) {
    run = await startRun(trigger, now);
    if (!run) {
      await releaseLock(owner);
      return { run: null, done: true, reason: "no_account" };
    }
  }

  const cursor = { counters: {}, errors: [], ...(run.cursor ?? {}) };
  delete cursor.retryAt;
  try {
    // At least one step per slice, so any budget makes progress.
    let steps = 0;
    let stopped = null;
    while (cursor.phase !== "done" && (steps++ === 0 || Date.now() - started < budgetMs)) {
      // Cooperative cancellation, checked between steps.
      if (!(await stillWanted(run.id))) {
        stopped = "cancelled";
        break;
      }
      const accountId = cursor.accounts[cursor.accountIndex ?? 0];
      const account = accountId ? await prisma.gitHubAccount.findUnique({ where: { id: accountId } }) : null;
      try {
        if (["identity", "repositories", "contributions"].includes(cursor.phase) && (!account || account.status !== "active")) {
          cursor.phase = "next_account";
        } else if (cursor.phase === "identity") await stepIdentity(run, cursor, account, deps);
        else if (cursor.phase === "repositories") await stepRepositories(run, cursor, account, deps);
        else if (cursor.phase === "contributions") await stepContributions(run, cursor, account, deps);
        else if (cursor.phase === "enrich") await stepEnrich(run, cursor, deps);
        else if (cursor.phase === "reconcile") await stepReconcile(run, cursor, deps);

        if (cursor.phase === "next_account") {
          cursor.accountIndex = (cursor.accountIndex ?? 0) + 1;
          cursor.phase = cursor.accountIndex < cursor.accounts.length ? "identity" : "enrich";
          cursor.repoUrl = null;
          cursor.years = [];
          cursor.yearIndex = 0;
        }
      } catch (error) {
        if (error instanceof RateLimitError) {
          cursor.retryAt = new Date(error.retryAt ?? Date.now() + 3600_000).toISOString();
          pushError(cursor, error, "Quota GitHub");
          break;
        }
        if (error instanceof AuthError && account) {
          await markAccountError(account.id, "expired", error.message);
          pushError(cursor, error, `Compte ${account.login}`);
          cursor.phase = "next_account";
          continue;
        }
        // Unknown error on a step: report it and move on rather than looping on it.
        console.error("[github-sync] step failed:", cursor.phase, error?.message);
        pushError(cursor, error, `Étape ${cursor.phase}`);
        if (cursor.phase === "repositories") cursor.phase = "contributions"; // page skipped: lost check disabled (reposComplete unset)
        else if (cursor.phase === "contributions") cursor.yearIndex = (cursor.yearIndex ?? 0) + 1;
        else if (cursor.phase === "identity") cursor.phase = "next_account";
        else if (cursor.phase === "reconcile") cursor.reconcileOffset = (cursor.reconcileOffset ?? 0) + RECONCILE_CHUNK;
        if (cursor.phase === "next_account") {
          cursor.accountIndex = (cursor.accountIndex ?? 0) + 1;
          cursor.phase = cursor.accountIndex < cursor.accounts.length ? "identity" : "enrich";
        }
      }
      // Progress is written only while the run is still wanted (not cancelled meanwhile).
      const progressed = await prisma.syncRun.updateMany({
        where: { id: run.id, status: "running", cancelRequestedAt: null },
        data: { cursor, phase: cursor.phase, counters: cursor.counters, errors: cursor.errors, heartbeatAt: new Date() },
      });
      if (progressed.count !== 1) {
        stopped = "cancelled";
        break;
      }
      if (!(await acquireLock(owner))) {
        // Lease lost (expired and taken by another slice): stop without any further write.
        stopped = "lease_lost";
        break;
      }
    }

    if (stopped) {
      run = await prisma.syncRun.findUnique({ where: { id: run.id } });
      return { run: publicRun(run), done: false, reason: stopped };
    }

    const done = cursor.phase === "done";
    const finishedAt = new Date();
    const finalized = await prisma.syncRun.updateMany({
      where: { id: run.id, status: "running", cancelRequestedAt: null },
      data: {
        cursor,
        phase: cursor.phase,
        counters: cursor.counters,
        errors: cursor.errors,
        heartbeatAt: finishedAt,
        ...(done ? { status: cursor.errors.length ? "partial" : "success", finishedAt } : {}),
      },
    });
    run = await prisma.syncRun.findUnique({ where: { id: run.id } });
    if (finalized.count !== 1) return { run: publicRun(run), done: false, reason: "cancelled" };
    if (done) {
      await prisma.gitHubSyncState.update({ where: { id: SYNC_STATE_ID }, data: { lastSuccessAt: finishedAt } });
      await prisma.gitHubAccount.updateMany({ where: { id: { in: cursor.accounts }, status: "active" }, data: { lastSyncAt: finishedAt } });
      // Never blocks nor breaks the sync.
      await Promise.resolve(deps.onFinished?.(run)).catch(() => undefined);
    }
    if (cursor.revalidate && deps.revalidate) {
      try {
        deps.revalidate();
      } catch {
        /* outside a request: pages are dynamic anyway */
      }
    }
    return { run: publicRun(run), done };
  } finally {
    await releaseLock(owner);
  }
}

/**
 * Stops the running run (admin "Arrêter"). Data already synced is kept.
 * The cancellation is persisted: a slice still working sees it between two
 * steps and stops writing; the lock is NOT released under it (it is released
 * by that slice, or expires if the process died), so a new run never works
 * in parallel with a cancelled one.
 */
export async function cancelRunningSync() {
  const run = await prisma.syncRun.findFirst({ where: { status: "running" }, orderBy: { startedAt: "desc" } });
  if (!run) return null;
  const at = new Date();
  await prisma.syncRun.updateMany({
    where: { id: run.id, status: "running" },
    data: {
      status: "failed",
      cancelRequestedAt: at,
      finishedAt: at,
      errors: [...(run.errors ?? []), { scope: "Arrêt", message: "Synchronisation arrêtée depuis l'administration.", at: at.toISOString() }],
    },
  });
  return run.id;
}
