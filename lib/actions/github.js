"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth/current-user";
import { prisma } from "../prisma";
import { Prisma } from "../generated/prisma/client";
import { createGitHubClient } from "../github/client";
import { fetchTokenScopes, fetchViewer } from "../github/discovery";
import { hasEncryptionKey } from "../github/crypto";
import { clientForAccount, reencryptTokens, revokeAccount, saveAccountTokens } from "../github/accounts";
import { cancelRunningSync, getSyncState, runSyncSlice, SYNC_STATE_ID, upsertRepository } from "../github/sync";
import { buildProjectDraft, guessRepoRole } from "../github/prefill";
import { isOwnedBy } from "../github/qualify";
import { collectRepoSources, generateProjectText, isGroqConfigured, projectFieldsFromAi, repositoryUpdateFromSources } from "../github/ai-draft";
import { qualifyRepository, mergeContributionWindows } from "../github/qualify";
import { normalizeRestRepo } from "../github/normalize";
import { snapshotRevision, withPendingRevision } from "../project-editorial";

const revalidateAdmin = () => {
  revalidatePath("/admin", "layout");
};
const revalidateSite = () => revalidatePath("/", "layout");

/* ---------------------------------------------------------------- */
/* Connection                                                        */
/* ---------------------------------------------------------------- */

/**
 * Fallback connection with a fine-grained personal access token (read-only
 * permissions: Metadata, Contents). Stored encrypted, never shown again.
 */
export async function connectPersonalTokenAction(prevState, formData) {
  await requireAdmin();
  const token = String(formData.get("token") ?? "").trim();
  if (!/^(github_pat_[A-Za-z0-9_]{20,250}|ghp_[A-Za-z0-9]{30,60})$/.test(token)) {
    return { error: "Collez un jeton GitHub valide (commençant par github_pat_ ou ghp_).", at: Date.now() };
  }
  if (!hasEncryptionKey()) return { error: "GITHUB_TOKEN_ENCRYPTION_KEYS n'est pas configuré côté serveur : le jeton ne peut pas être stocké.", at: Date.now() };
  try {
    const client = createGitHubClient({ token });
    const identity = await fetchViewer(client);
    const scopes = await fetchTokenScopes(client).catch(() => null);
    await saveAccountTokens({ identity, authType: "personal_token", tokens: { accessToken: token }, permissions: scopes });
    revalidateAdmin();
    return { success: true, message: `Compte GitHub ${identity.login} connecté.`, at: Date.now() };
  } catch (error) {
    console.error("[github] personal token rejected:", error?.code ?? error?.name);
    return { error: "GitHub a refusé ce jeton (expiré, révoqué ou sans accès en lecture).", at: Date.now() };
  }
}

export async function revokeGitHubAccountAction(accountId) {
  await requireAdmin();
  const { revokedOnGitHub } = await revokeAccount(accountId);
  revalidateAdmin();
  return {
    success: true,
    message: revokedOnGitHub
      ? "Connexion révoquée (jetons supprimés ici et sur GitHub). Les données synchronisées sont conservées."
      : "Jetons supprimés. Pensez à révoquer aussi l'autorisation depuis GitHub (Settings › Applications).",
  };
}

export async function setPrimaryGitHubAccountAction(accountId) {
  await requireAdmin();
  await prisma.$transaction([
    prisma.gitHubAccount.updateMany({ data: { isPrimary: false } }),
    prisma.gitHubAccount.update({ where: { id: accountId }, data: { isPrimary: true } }),
  ]);
  revalidateAdmin();
  return { success: true };
}

export async function updateSyncSettingsAction(settings) {
  await requireAdmin();
  const data = {};
  if (typeof settings?.autoSync === "boolean") data.autoSync = settings.autoSync;
  if (typeof settings?.includeForks === "boolean") data.includeForks = settings.includeForks;
  await getSyncState();
  await prisma.gitHubSyncState.update({ where: { id: SYNC_STATE_ID }, data });
  revalidateAdmin();
  return { success: true };
}

export async function reencryptTokensAction() {
  await requireAdmin();
  try {
    const { updated, total } = await reencryptTokens();
    return { success: true, message: `${updated} compte(s) sur ${total} rechiffré(s) avec la clé courante.` };
  } catch (error) {
    return { error: error.message };
  }
}

/* ---------------------------------------------------------------- */
/* Sync                                                              */
/* ---------------------------------------------------------------- */

/** One slice of sync (a few seconds); the client calls it again until done. */
export async function syncGitHubAction() {
  await requireAdmin();
  const result = await runSyncSlice({ trigger: "manual", budgetMs: 8_000, deps: { revalidate: revalidateSite } });
  if (result.done) revalidateAdmin();
  return JSON.parse(JSON.stringify(result));
}

export async function cancelSyncAction() {
  await requireAdmin();
  await cancelRunningSync();
  revalidateAdmin();
  return { success: true };
}

/* ---------------------------------------------------------------- */
/* Discovery centre                                                  */
/* ---------------------------------------------------------------- */

const ids = (value) => (Array.isArray(value) ? value : [value]).map(String).filter(Boolean).slice(0, 50);

export async function ignoreDiscoveriesAction(discoveryIds, reason = "") {
  await requireAdmin();
  const list = ids(discoveryIds);
  await prisma.projectDiscovery.updateMany({
    where: { id: { in: list }, state: { not: "linked" } },
    data: { state: "ignored", ignoredAt: new Date(), ignoreReason: String(reason).slice(0, 120) || null },
  });
  revalidateAdmin();
  return { success: true, count: list.length };
}

export async function restoreDiscoveryAction(discoveryId) {
  await requireAdmin();
  const discovery = await prisma.projectDiscovery.findUnique({ where: { id: discoveryId } });
  if (!discovery) return { error: "Candidat introuvable." };
  const strong = ["personal", "independent_fork", "integrated", "code"].includes(discovery.qualification);
  await prisma.projectDiscovery.update({
    where: { id: discoveryId },
    data: { state: strong || discovery.confirmedAt ? "new" : "candidate", ignoredAt: null, ignoreReason: null },
  });
  revalidateAdmin();
  return { success: true };
}

/** Manual declaration: the admin confirms a participation the evidence could not prove. */
export async function confirmDiscoveryAction(discoveryId) {
  await requireAdmin();
  await prisma.projectDiscovery.update({ where: { id: discoveryId }, data: { confirmedAt: new Date(), state: "new" } });
  revalidateAdmin();
  return { success: true };
}

/** Connection used to read a repository: one that proved access to it, else the primary one. */
async function accountIdForRepository(repository) {
  const fromEvidence = repository.contributions?.find((contribution) => contribution.accountId)?.accountId;
  if (fromEvidence) return fromEvidence;
  const account = await prisma.gitHubAccount.findFirst({ where: { status: "active" }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }], select: { id: true } });
  return account?.id ?? null;
}

/**
 * Reads the repository again (full README, manifests, tree, public site) and
 * stores the refreshed analysis. Never throws: without sources the factual
 * prefill uses what is already stored.
 */
async function enrichRepository(repository) {
  try {
    const accountId = await accountIdForRepository(repository);
    if (!accountId) return { repo: repository, sources: null, warning: "Aucun compte GitHub connecté pour lire le dépôt." };
    const client = await clientForAccount(accountId);
    const sources = await collectRepoSources({ client, repo: repository });
    const update = repositoryUpdateFromSources(sources);
    await prisma.gitHubRepository.update({ where: { id: repository.id }, data: update }).catch(() => null);
    const fresh = Object.fromEntries(Object.entries(sources.fresh ?? {}).filter(([, value]) => value !== undefined));
    return { repo: { ...repository, ...fresh, ...update, id: repository.id }, sources, warning: null };
  } catch (error) {
    return { repo: repository, sources: null, warning: `Lecture du dépôt impossible : ${error?.message ?? "erreur inconnue"}` };
  }
}

/**
 * "Compléter avec l'IA": fills the blank fields of a project from its primary
 * repository. Nothing already written is replaced. A published project is
 * left untouched (its edits go through a pending revision).
 */
export async function fillProjectWithAIAction(projectId) {
  await requireAdmin();
  if (!isGroqConfigured()) return { error: "L'IA n'est pas configurée : ajoutez GROQ_API_KEY dans les variables d'environnement." };
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { repositories: { include: { repository: { include: { contributions: true } } } } },
  });
  if (!project) return { error: "Réalisation introuvable." };
  if (project.status === "published") return { error: "Fiche déjà publiée : l'IA ne complète que les brouillons." };
  const link = project.repositories.find((r) => r.isPrimary) ?? project.repositories[0];
  if (!link) return { error: "Associez d'abord un dépôt GitHub à cette réalisation (section « Dépôts & liens »)." };

  const enriched = await enrichRepository(link.repository);
  if (!enriched.sources) return { error: enriched.warning ?? "Lecture du dépôt impossible." };
  const accounts = await prisma.gitHubAccount.findMany({ select: { githubId: true, login: true } });
  const owned = accounts.some((account) => isOwnedBy(enriched.repo, account));
  const base = {
    participation: project.participation,
    contexts: project.contexts,
    organization: project.organization,
    periodStart: project.periodStart,
    periodEnd: project.periodEnd,
  };
  const others = project.repositories.filter((r) => r !== link).map((r) => r.repository);
  const generated = await generateProjectText({ repo: enriched.repo, sources: enriched.sources, base, owned, otherRepos: others });
  if (!generated.fr) return { error: generated.warning ?? "La rédaction IA a échoué." };

  const data = projectFieldsFromAi(project, generated, { onlyEmpty: true });
  const filled = Object.keys(data).length;
  if (!filled) return { success: true, filled: 0, warning: generated.warning, message: "Tous les champs étaient déjà remplis : rien n'a été modifié." };
  await prisma.project.update({ where: { id: projectId }, data: { ...data, revision: { increment: 1 } } });
  revalidateAdmin();
  return { success: true, filled, warning: generated.warning, message: "Champs vides complétés par l'IA. Relisez avant de publier." };
}

async function loadForDraft(discoveryIds) {
  return prisma.projectDiscovery.findMany({
    where: { id: { in: discoveryIds } },
    include: { repository: { include: { contributions: true, projects: true } } },
  });
}

/**
 * Creates ONE draft project from one or several candidates (frontend + backend…).
 * Never published: the admin reviews it, adds screenshots, then publishes.
 */
export async function createProjectFromDiscoveriesAction(discoveryIds, primaryId) {
  await requireAdmin();
  const list = ids(discoveryIds);
  const discoveries = await loadForDraft(list);
  if (!discoveries.length) return { error: "Aucun candidat sélectionné." };
  if (discoveries.some((d) => d.repository.projects.length)) return { error: "Un des dépôts est déjà associé à une réalisation." };
  const primary = discoveries.find((d) => d.id === primaryId) ?? [...discoveries].sort((a, b) => b.score - a.score)[0];
  const others = discoveries.filter((d) => d !== primary);

  const [accounts, slugs] = await Promise.all([
    prisma.gitHubAccount.findMany({ select: { githubId: true, login: true } }),
    prisma.project.findMany({ select: { slug: true } }),
  ]);
  const contributions = mergeContributionWindows(discoveries.flatMap((d) => d.repository.contributions.filter((c) => !["owner", "access"].includes(c.kind))));
  // Fresh sources (full README, tree, site) for the factual prefill and the AI writing.
  const enriched = await enrichRepository(primary.repository);
  const repo = enriched.repo;
  const qualification = qualifyRepository({ repo, accounts, contributions, contributorsCount: repo.contributorsCount });
  let { draft } = buildProjectDraft({
    repo,
    accounts,
    qualification,
    contributions,
    takenSlugs: new Set(slugs.map((s) => s.slug)),
    extraRepos: others.map((d) => d.repository),
    contributorsCount: repo.contributorsCount,
    stackLayers: repo.stackLayers ?? {},
  });
  let aiWarning = enriched.warning;
  if (enriched.sources && isGroqConfigured()) {
    const owned = accounts.some((account) => isOwnedBy(repo, account));
    const generated = await generateProjectText({ repo, sources: enriched.sources, base: draft, owned, otherRepos: others.map((d) => d.repository) });
    draft = { ...draft, ...projectFieldsFromAi(draft, generated) };
    aiWarning = generated.warning;
  }

  const last = await prisma.project.aggregate({ _max: { order: true } });
  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.project.create({
      data: {
        title: draft.title,
        slug: draft.slug,
        category: draft.category,
        visibility: draft.visibility,
        summary: draft.summary || "",
        technologies: draft.technologies,
        publicUrl: draft.publicUrl,
        githubUrl: draft.githubUrl,
        ctaLabel: "Discutons-en",
        ctaHref: `/contact?project=${draft.slug}`,
        status: "draft",
        origin: "github",
        order: (last._max.order ?? -1) + 1,
        seoDescription: draft.seoDescription,
        caseStudy: draft.caseStudy,
        en: draft.en ?? Prisma.DbNull,
        contexts: draft.contexts,
        participation: draft.participation,
        periodStart: draft.periodStart,
        periodEnd: draft.periodEnd,
        organization: draft.organization,
      },
      select: { id: true },
    });
    for (const discovery of [primary, ...others]) {
      await tx.projectRepository.create({
        data: {
          projectId: created.id,
          repositoryId: discovery.repositoryId,
          isPrimary: discovery === primary,
          role: discovery === primary && !others.length ? "main" : guessRepoRole(discovery.repository.name),
          linkedBy: "manual",
        },
      });
      await tx.projectDiscovery.update({ where: { id: discovery.id }, data: { state: "linked", suggestedProjectId: null } });
    }
    return created;
  });
  revalidateAdmin();
  const createdState = !isGroqConfigured() ? "github" : aiWarning ? "github-partial" : "github-ai";
  redirect(`/admin/projets/${project.id}?created=${createdState}`);
}

/** Associates candidates with an existing project: its content, images and slug are untouched. */
export async function linkDiscoveriesToProjectAction(discoveryIds, projectId) {
  await requireAdmin();
  const list = ids(discoveryIds);
  const [project, discoveries] = await Promise.all([
    prisma.project.findUnique({ where: { id: projectId }, select: { id: true, repositories: { select: { isPrimary: true } } } }),
    loadForDraft(list),
  ]);
  if (!project) return { error: "Réalisation introuvable." };
  if (discoveries.some((d) => d.repository.projects.length)) return { error: "Un des dépôts est déjà associé à une réalisation." };
  let hasPrimary = project.repositories.some((r) => r.isPrimary);
  await prisma.$transaction(async (tx) => {
    for (const discovery of discoveries) {
      await tx.projectRepository.create({
        data: { projectId, repositoryId: discovery.repositoryId, isPrimary: !hasPrimary, role: guessRepoRole(discovery.repository.name), linkedBy: "manual" },
      });
      hasPrimary = true;
      await tx.projectDiscovery.update({ where: { id: discovery.id }, data: { state: "linked", suggestedProjectId: null } });
    }
  });
  revalidateAdmin();
  return { success: true, count: discoveries.length };
}

/* ---------------------------------------------------------------- */
/* Repositories of a project                                         */
/* ---------------------------------------------------------------- */

export async function unlinkRepositoryAction(projectId, repositoryId) {
  await requireAdmin();
  const link = await prisma.projectRepository.findFirst({ where: { projectId, repositoryId } });
  if (!link) return { error: "Association introuvable." };
  await prisma.$transaction(async (tx) => {
    await tx.projectRepository.delete({ where: { id: link.id } });
    await tx.projectDiscovery.updateMany({ where: { repositoryId }, data: { state: "new", changes: Prisma.DbNull } });
    if (link.isPrimary) {
      const next = await tx.projectRepository.findFirst({ where: { projectId }, orderBy: { createdAt: "asc" } });
      if (next) await tx.projectRepository.update({ where: { id: next.id }, data: { isPrimary: true } });
    }
  });
  revalidateAdmin();
  return { success: true };
}

const ROLES = ["main", "frontend", "backend", "mobile", "library", "infra", "other"];

export async function updateRepositoryLinkAction(projectId, repositoryId, { role, primary } = {}) {
  await requireAdmin();
  const link = await prisma.projectRepository.findFirst({ where: { projectId, repositoryId } });
  if (!link) return { error: "Association introuvable." };
  await prisma.$transaction(async (tx) => {
    if (primary) await tx.projectRepository.updateMany({ where: { projectId }, data: { isPrimary: false } });
    await tx.projectRepository.update({
      where: { id: link.id },
      data: { ...(ROLES.includes(role) ? { role } : {}), ...(primary ? { isPrimary: true } : {}) },
    });
  });
  revalidateAdmin();
  return { success: true };
}

/** Manual association from a GitHub URL (verified through the API when an account can read it). */
export async function addRepositoryByUrlAction(projectId, url) {
  await requireAdmin();
  const match = String(url ?? "").trim().match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?\/?$/);
  if (!match) return { error: "Saisissez l'adresse d'un dépôt, ex. https://github.com/compte/depot." };
  const accounts = await prisma.gitHubAccount.findMany({ where: { status: "active" }, orderBy: { isPrimary: "desc" }, select: { id: true } });
  if (!accounts.length) return { error: "Connectez d'abord un compte GitHub (Paramètres). Sinon, renseignez le lien dans « Dépôt GitHub »." };
  let fresh = null;
  for (const account of accounts) {
    try {
      const client = await clientForAccount(account.id);
      const result = await client.request(`/repos/${match[1]}/${match[2]}`, { allow404: true });
      if (result.status !== 404) {
        fresh = normalizeRestRepo(result.data);
        break;
      }
    } catch {
      /* try the next account */
    }
  }
  if (!fresh) return { error: "Dépôt introuvable ou inaccessible avec vos connexions GitHub." };
  const repo = await upsertRepository(fresh, { counters: {}, errors: [] });
  const existing = await prisma.projectRepository.findUnique({ where: { repositoryId: repo.id } });
  if (existing) return { error: existing.projectId === projectId ? "Ce dépôt est déjà associé." : "Ce dépôt est déjà associé à une autre réalisation." };
  const hasPrimary = (await prisma.projectRepository.count({ where: { projectId, isPrimary: true } })) > 0;
  await prisma.$transaction([
    prisma.projectRepository.create({ data: { projectId, repositoryId: repo.id, isPrimary: !hasPrimary, role: guessRepoRole(repo.name), linkedBy: "manual" } }),
    prisma.projectDiscovery.upsert({
      where: { repositoryId: repo.id },
      update: { state: "linked", confirmedAt: new Date() },
      create: {
        repositoryId: repo.id,
        state: "linked",
        confirmedAt: new Date(),
        qualification: "unproven",
        reasons: [{ code: "manual", text: "Associé manuellement : participation déclarée, pas encore vérifiée par la synchronisation." }],
      },
    }),
  ]);
  revalidateAdmin();
  return { success: true, message: `Dépôt ${repo.fullName} associé. Ses détails seront analysés à la prochaine synchronisation.` };
}

/* ---------------------------------------------------------------- */
/* GitHub change suggestions                                          */
/* ---------------------------------------------------------------- */

/**
 * mode "apply": copy the new GitHub value into the project (as a pending
 * revision when the project is published); "keep": keep my version;
 * "never": keep my version and ignore future changes of this field.
 */
export async function resolveRepositoryChangeAction(projectId, repositoryId, field, mode) {
  await requireAdmin();
  const [project, repo] = await Promise.all([
    prisma.project.findUnique({ where: { id: projectId } }),
    prisma.gitHubRepository.findUnique({ where: { id: repositoryId }, include: { discovery: true, projects: { where: { projectId } } } }),
  ]);
  if (!project || !repo?.projects.length || !repo.discovery) return { error: "Suggestion introuvable." };
  const changes = Array.isArray(repo.discovery.changes) ? repo.discovery.changes : [];
  const change = changes.find((c) => c.field === field);
  if (!change) return { error: "Suggestion déjà traitée." };

  if (mode === "apply") {
    const current = withPendingRevision(project);
    const patch = {};
    if (field === "description" && change.after && change.after.length >= 20) patch.summary = change.after.slice(0, 400);
    if (field === "homepage" && !repo.isPrivate) patch.publicUrl = change.after ?? null;
    if (field === "fullName" && !repo.isPrivate && current.githubUrl) patch.githubUrl = repo.htmlUrl;
    if (field === "detectedStack") {
      patch.technologies = [...new Set([...(current.technologies ?? []), ...(change.after ?? [])])].slice(0, 12);
    }
    if (!Object.keys(patch).length) return { error: "Cette information n'a pas d'équivalent à appliquer : choisissez « Garder ma version »." };
    if (project.status === "published") {
      await prisma.project.update({
        where: { id: projectId },
        data: { pendingRevision: snapshotRevision({ ...current, ...patch }), pendingRevisionAt: new Date(), revision: { increment: 1 } },
      });
    } else {
      await prisma.project.update({ where: { id: projectId }, data: { ...patch, revision: { increment: 1 } } });
    }
  }
  await prisma.projectDiscovery.update({
    where: { id: repo.discovery.id },
    data: {
      changes: changes.filter((c) => c.field !== field),
      ...(mode === "never" ? { dismissedFields: [...new Set([...(repo.discovery.dismissedFields ?? []), field])] } : {}),
    },
  });
  revalidateAdmin();
  return { success: true };
}

export async function clearReviewReasonAction(projectId) {
  await requireAdmin();
  await prisma.project.update({ where: { id: projectId }, data: { reviewReason: null } });
  revalidateAdmin();
  return { success: true };
}

/* ---------------------------------------------------------------- */
/* Hero and bulk actions                                              */
/* ---------------------------------------------------------------- */

/** Hero composition: up to three projects, in order (first = main frame). */
export async function setHeroProjectsAction(projectIds) {
  await requireAdmin();
  const list = ids(projectIds).slice(0, 3);
  if (new Set(list).size !== list.length) return { error: "Un projet ne peut occuper qu'une place dans le hero." };
  const found = await prisma.project.count({ where: { id: { in: list } } });
  if (found !== list.length) return { error: "Projet introuvable." };
  await prisma.$transaction([
    prisma.project.updateMany({ where: { heroRank: { not: null } }, data: { heroRank: null } }),
    ...list.map((id, index) => prisma.project.update({ where: { id }, data: { heroRank: index + 1 } })),
  ]);
  revalidateSite();
  revalidateAdmin();
  return { success: true };
}

const BULK = {
  archive: { status: "archived" },
  draft: { status: "draft" },
  feature: { featured: true },
  unfeature: { featured: false },
};

/** Grouped actions. Publishing is deliberately not available in bulk. */
export async function bulkProjectsAction(projectIds, operation) {
  await requireAdmin();
  const data = BULK[operation];
  if (!data) return { error: "Action groupée inconnue." };
  const list = ids(projectIds);
  const result = await prisma.project.updateMany({ where: { id: { in: list } }, data });
  revalidateSite();
  revalidateAdmin();
  return { success: true, count: result.count };
}
