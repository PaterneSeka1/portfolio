import { prisma } from "@/server/db/prisma";
import { listAccounts } from "./accounts";
import { getLatestRun, getSyncState } from "./sync";
import { getOAuthConfig, installationUrl } from "./oauth";
import { hasEncryptionKey } from "@/server/security/crypto";
import { suggestGroups } from "../domain/prefill";
import { editorialState } from "@/features/projects/domain/editorial";

/** Everything the "Intégration GitHub" panel needs. Never includes a token. */
export async function getGitHubOverview() {
  const [accounts, state, run, byState] = await Promise.all([
    listAccounts(),
    getSyncState(),
    getLatestRun(),
    prisma.projectDiscovery.groupBy({ by: ["state"], _count: { _all: true } }),
  ]);
  const config = getOAuthConfig();
  return {
    accounts: accounts.map((account) => ({
      ...account,
      tokenExpiresAt: account.tokenExpiresAt?.toISOString() ?? null,
      refreshExpiresAt: account.refreshExpiresAt?.toISOString() ?? null,
      lastSyncAt: account.lastSyncAt?.toISOString() ?? null,
      createdAt: account.createdAt.toISOString(),
    })),
    settings: { autoSync: state.autoSync, includeForks: state.includeForks, lastSuccessAt: state.lastSuccessAt?.toISOString() ?? null },
    run: run ? JSON.parse(JSON.stringify(run)) : null,
    discoveries: Object.fromEntries(byState.map((row) => [row.state, row._count._all])),
    config: {
      oauth: config.configured,
      installUrl: installationUrl(config.appSlug),
      webhook: Boolean(config.webhookSecret),
      encryption: hasEncryptionKey(),
      cron: Boolean(process.env.CRON_SECRET && process.env.CRON_SECRET.length >= 16),
      callbackUrl: config.redirectUri,
    },
  };
}

const sumKinds = (contributions) => {
  const result = {};
  for (const c of contributions) {
    const current = (result[c.kind] ??= { count: 0, firstAt: null, lastAt: null });
    current.count += c.count;
    if (c.firstAt && (!current.firstAt || c.firstAt < current.firstAt)) current.firstAt = c.firstAt;
    if (c.lastAt && (!current.lastAt || c.lastAt > current.lastAt)) current.lastAt = c.lastAt;
  }
  return result;
};

/** Discovery centre: every candidate with its evidence (admin only). */
export async function getDiscoveries() {
  const rows = await prisma.projectDiscovery.findMany({
    where: { state: { not: "linked" } },
    orderBy: [{ score: "desc" }, { firstSeenAt: "desc" }],
    include: {
      suggestedProject: { select: { id: true, title: true } },
      repository: {
        include: { contributions: { select: { kind: true, count: true, firstAt: true, lastAt: true } } },
      },
    },
  });
  const items = rows.map((row) => {
    const repo = row.repository;
    return {
      id: row.id,
      state: row.state,
      qualification: row.qualification,
      score: row.score,
      reasons: row.reasons ?? [],
      forkKind: row.forkKind,
      confirmedAt: row.confirmedAt?.toISOString() ?? null,
      ignoreReason: row.ignoreReason,
      firstSeenAt: row.firstSeenAt.toISOString(),
      suggestedProject: row.suggestedProject,
      repository: {
        id: repo.id,
        name: repo.name,
        fullName: repo.fullName,
        ownerLogin: repo.ownerLogin,
        ownerType: repo.ownerType,
        description: repo.description,
        readmeExcerpt: repo.readmeExcerpt,
        htmlUrl: repo.htmlUrl,
        homepage: repo.homepage,
        isPrivate: repo.isPrivate,
        isFork: repo.isFork,
        isArchived: repo.isArchived,
        parentFullName: repo.parentFullName,
        topics: repo.topics,
        detectedStack: repo.detectedStack,
        primaryLanguage: repo.primaryLanguage,
        accessState: repo.accessState,
        pushedAt: repo.ghPushedAt?.toISOString() ?? null,
        contributions: Object.fromEntries(
          Object.entries(sumKinds(repo.contributions)).map(([kind, w]) => [kind, { count: w.count, firstAt: w.firstAt?.toISOString() ?? null, lastAt: w.lastAt?.toISOString() ?? null }])
        ),
      },
    };
  });
  const groups = suggestGroups(items.filter((item) => item.state !== "ignored").map((item) => ({ id: item.id, name: item.repository.name, ownerLogin: item.repository.ownerLogin })));
  return { items, groups };
}

/** Dashboard summary: only what needs an action. */
export async function getGitHubDashboard() {
  const [discoveries, projects, run, accounts] = await Promise.all([
    prisma.projectDiscovery.groupBy({ by: ["state"], _count: { _all: true } }),
    prisma.project.findMany({
      where: { status: { not: "archived" } },
      select: {
        id: true,
        title: true,
        status: true,
        origin: true,
        revision: true,
        summary: true,
        category: true,
        technologies: true,
        visibility: true,
        contexts: true,
        organization: true,
        participation: true,
        caseStudy: true,
        en: true,
        disclosureConfirmedAt: true,
        pendingRevisionAt: true,
        reviewReason: true,
        _count: { select: { images: true } },
      },
    }),
    getLatestRun(),
    prisma.gitHubAccount.findMany({ where: { status: { in: ["expired", "error"] } }, select: { login: true, status: true, lastError: true } }),
  ]);
  const byState = Object.fromEntries(discoveries.map((row) => [row.state, row._count._all]));
  const states = projects.map((project) => ({
    project,
    state: editorialState({ ...project, imagesCount: project._count.images, pendingRevision: project.pendingRevisionAt ? {} : null }),
  }));
  const count = (state) => states.filter((entry) => entry.state === state).length;
  return {
    detected: (byState.new ?? 0) + (byState.candidate ?? 0),
    newCount: byState.new ?? 0,
    toComplete: count("to_complete") + count("new"),
    ready: count("ready"),
    published: count("published") + count("changes"),
    changes: count("changes"),
    flagged: projects.filter((project) => project.reviewReason).map((project) => ({ id: project.id, title: project.title, reason: project.reviewReason })),
    run: run ? JSON.parse(JSON.stringify(run)) : null,
    accountIssues: accounts,
    hasAccount: (await prisma.gitHubAccount.count()) > 0,
    skillSuggestions: await suggestSkills(),
  };
}

/**
 * Technologies used in published projects (or detected in their repositories)
 * that the Technologies page does not list yet. Suggestions only: a technology
 * found in a project is not a mastered skill, the admin decides.
 */
export async function suggestSkills(limit = 6) {
  const [skills, projects] = await Promise.all([
    prisma.skill.findMany({ select: { name: true } }),
    prisma.project.findMany({
      where: { status: "published" },
      select: { technologies: true, repositories: { select: { repository: { select: { detectedStack: true } } } } },
    }),
  ]);
  const known = new Set(skills.map((skill) => skill.name.trim().toLowerCase()));
  const counts = new Map();
  for (const project of projects) {
    const techs = new Set([...project.technologies, ...project.repositories.flatMap((link) => link.repository.detectedStack)]);
    for (const tech of techs) {
      const key = tech.trim().toLowerCase();
      if (!key || known.has(key)) continue;
      counts.set(tech.trim(), (counts.get(tech.trim()) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([name, projectsCount]) => ({ name, projects: projectsCount }));
}
