/**
 * AI preparation of a project page, as a persisted, resumable run
 * (audit ADM-03, ADM-07, ADM-08).
 *
 * Steps: sources → draft_fr → translate_en → done. Each validated step is
 * stored before the next one starts: an English failure keeps the French
 * result, a closed tab or a killed process leaves a run that can be resumed
 * (lease), and a double click never starts two runs. The run never writes the
 * project: the admin reviews the proposals and applies a selection, through
 * the atomic revision check (published project: into the pending revision).
 *
 * Sources: README (sanitised, `readmeForPrompt`), structural manifest
 * summaries, file tree without ignored paths, public site through the safe
 * fetch, for the primary repository; stored facts (description, detected
 * stack, layers) for the secondary ones. Raw sources are not persisted; only
 * their provenance (repository, commit, files, site).
 */
import { prisma } from "../../../lib/prisma";
import { clientForAccount } from "../../../lib/github/accounts.js";
import { collectRepoSources, generateFrench, generateEnglish, repositoryUpdateFromSources, PROMPT_VERSION } from "../../../lib/github/ai-draft.js";
import { isOwnedBy } from "../../../lib/github/qualify.js";
import { groqModel, isGroqConfigured } from "../../../lib/ai/groq.js";
import { snapshotRevision, withPendingRevision } from "../../../lib/project-editorial.js";
import { applySelection, buildProposals } from "../domain/proposals.js";
import { RevisionConflictError, saveProjectContent } from "../../projects/server/project-writes.js";

/** Whole-run budget per request, below the 60 s page limit (maxDuration). */
export const STEP_BUDGET_MS = 50_000;
const LEASE_MS = 70_000;
const ACTIVE = ["running"];

export class AiRunError extends Error {
  constructor(message, code = "ai_error") {
    super(message);
    this.code = code;
  }
}

async function accountIdFor(repository) {
  const fromEvidence = repository.contributions?.find((contribution) => contribution.accountId)?.accountId;
  if (fromEvidence) return fromEvidence;
  const account = await prisma.gitHubAccount.findFirst({ where: { status: "active" }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }], select: { id: true } });
  return account?.id ?? null;
}

/**
 * Reads the repository again (full README, manifests, tree, public site) and
 * stores the refreshed analysis. Never throws.
 */
export async function enrichRepository(repository) {
  try {
    const accountId = await accountIdFor(repository);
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

async function loadProject(projectId) {
  return prisma.project.findUnique({
    where: { id: projectId },
    include: {
      images: true,
      repositories: { orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }], include: { repository: { include: { contributions: true } } } },
    },
  });
}

/** What will be sent to the provider, shown before the run starts. */
export function runScope(project) {
  const repos = project.repositories.map((link) => ({
    fullName: link.repository.fullName,
    isPrivate: link.repository.isPrivate,
    primary: link.isPrimary,
    role: link.role,
  }));
  return {
    provider: "Groq",
    model: groqModel(),
    repos,
    hasPrivate: repos.some((repo) => repo.isPrivate),
    sent: [
      "README assaini (sans code, liens internes ni lignes sensibles)",
      "Résumé structurel des fichiers de dépendances (noms et versions des bibliothèques)",
      "Arborescence des fichiers (dossiers ignorés et fichiers .env exclus)",
      "Texte du site public lié, s'il existe et si le dépôt est public",
      "Faits déjà connus des dépôts secondaires (description, technologies détectées)",
    ],
  };
}

/**
 * Starts a run (or returns the active one: no duplicate on double click).
 * @param {{ consentPrivate?: boolean }} [options]
 */
export async function startProjectAiRun(projectId, expectedRevision, { consentPrivate = false } = {}) {
  if (!isGroqConfigured()) throw new AiRunError("L'IA n'est pas configurée : ajoutez GROQ_API_KEY.", "not_configured");
  const project = await loadProject(projectId);
  if (!project) throw new AiRunError("Réalisation introuvable.", "not_found");
  if (!project.repositories.length) throw new AiRunError("Associez d'abord un dépôt GitHub à cette réalisation.", "no_repository");
  if (Number.isInteger(expectedRevision) && expectedRevision !== project.revision) throw new RevisionConflictError();
  const scope = runScope(project);
  if (scope.hasPrivate && !consentPrivate) {
    throw new AiRunError("Dépôt privé : confirmez que son contenu assaini peut être transmis au fournisseur IA.", "consent_required");
  }
  const active = await prisma.aiRun.findFirst({ where: { projectId, status: { in: ACTIVE } }, orderBy: { startedAt: "desc" } });
  if (active) return active;
  return prisma.aiRun.create({
    data: {
      projectId,
      provider: "groq",
      model: groqModel(),
      promptVersion: PROMPT_VERSION,
      baseRevision: project.revision,
      baseSnapshot: snapshotRevision(withPendingRevision(project)),
      sources: scope.repos.map((repo) => ({ repo: repo.fullName, role: repo.role, primary: repo.primary })),
    },
  });
}

/** Takes the lease of a run; false when another worker is advancing it. */
async function takeLease(runId, now = new Date()) {
  const taken = await prisma.aiRun.updateMany({
    where: { id: runId, status: { in: ACTIVE }, OR: [{ leaseUntil: null }, { leaseUntil: { lt: now } }] },
    data: { leaseUntil: new Date(now.getTime() + LEASE_MS), attempts: { increment: 1 } },
  });
  return taken.count === 1;
}

const stepUpdate = (runId, data) => prisma.aiRun.update({ where: { id: runId }, data });

/**
 * Advances a run as far as the budget allows. Safe to call again after a
 * failure, a timeout or from another tab.
 * @param {{ deps?: { enrich?: typeof enrichRepository, french?: Function, english?: Function, now?: () => number } }} [options]
 */
export async function advanceProjectAiRun(runId, { budgetMs = STEP_BUDGET_MS, deps = {} } = {}) {
  const enrich = deps.enrich ?? enrichRepository;
  const french = deps.french ?? generateFrench;
  const english = deps.english ?? generateEnglish;
  const clock = deps.now ?? Date.now;
  const started = clock();
  const remaining = () => budgetMs - (clock() - started);

  let run = await prisma.aiRun.findUnique({ where: { id: runId } });
  if (!run) throw new AiRunError("Exécution IA introuvable.", "not_found");
  if (run.status === "partial" && run.step === "translate_en") {
    // Resume of a failed translation: back to running for the English step only.
    run = await stepUpdate(run.id, { status: "running", error: null });
  }
  if (!ACTIVE.includes(run.status)) return run;
  if (!(await takeLease(run.id))) return run;

  try {
    if (run.step === "sources" || run.step === "draft_fr") {
      const project = await loadProject(run.projectId);
      if (!project) throw new AiRunError("Réalisation supprimée.", "not_found");
      const [primaryLink, ...others] = project.repositories;
      if (!primaryLink) throw new AiRunError("Aucun dépôt associé.", "no_repository");
      const enriched = await enrich(primaryLink.repository);
      if (!enriched.sources) throw new AiRunError(enriched.warning ?? "Lecture du dépôt impossible.", "sources");
      const accounts = await prisma.gitHubAccount.findMany({ select: { githubId: true, login: true } });
      const provenance = [
        {
          repo: enriched.repo.fullName,
          role: primaryLink.role,
          primary: true,
          commit: enriched.sources.details?.headSha ?? enriched.repo.ghPushedAt ?? null,
          files: [
            ...(enriched.sources.readmeText ? ["README"] : []),
            ...Object.keys(enriched.sources.manifests ?? {}),
          ].slice(0, 20),
          site: enriched.sources.site?.url ?? null,
        },
        ...others.map((link) => ({
          repo: link.repository.fullName,
          role: link.role,
          primary: false,
          commit: link.repository.ghPushedAt ?? null,
          files: ["analyse enregistrée (technologies détectées)"],
          site: null,
        })),
      ];
      run = await stepUpdate(run.id, { step: "draft_fr", sources: JSON.parse(JSON.stringify(provenance)) });
      if (remaining() < 15_000) return releaseLease(run.id);

      const base = withPendingRevision(project);
      const fr = await french({
        repo: enriched.repo,
        sources: enriched.sources,
        base,
        owned: accounts.some((account) => isOwnedBy(enriched.repo, account)),
        otherRepos: others.map((link) => ({ ...link.repository, role: link.role })),
        timeoutMs: Math.max(10_000, Math.min(40_000, remaining() - 5_000)),
      });
      run = await stepUpdate(run.id, { step: "translate_en", resultFr: fr });
    }

    if (run.step === "translate_en") {
      if (remaining() < 10_000) return releaseLease(run.id);
      try {
        const en = await english(run.resultFr, { timeoutMs: Math.max(8_000, Math.min(30_000, remaining() - 3_000)) });
        run = await stepUpdate(run.id, { step: "done", status: "ready", resultEn: en, leaseUntil: null, finishedAt: new Date() });
      } catch (error) {
        // The French result stays usable; the translation can be resumed alone.
        run = await stepUpdate(run.id, {
          status: "partial",
          leaseUntil: null,
          warning: `Version anglaise non générée (${error?.message ?? "erreur"}) : relancez la traduction ou traduisez à la main.`,
        });
      }
    }
    return run;
  } catch (error) {
    return stepUpdate(run.id, { status: "failed", error: String(error?.message ?? "Erreur inconnue").slice(0, 300), leaseUntil: null, finishedAt: new Date() });
  }
}

async function releaseLease(runId) {
  return stepUpdate(runId, { leaseUntil: null });
}

export async function cancelProjectAiRun(runId) {
  await prisma.aiRun.updateMany({ where: { id: runId, status: { in: [...ACTIVE, "partial"] } }, data: { status: "cancelled", leaseUntil: null, finishedAt: new Date() } });
}

/** Run + proposals computed against the project as it is now. */
export async function projectAiView(projectId) {
  const [project, run] = await Promise.all([
    loadProject(projectId),
    prisma.aiRun.findFirst({ where: { projectId }, orderBy: { startedAt: "desc" } }),
  ]);
  if (!project) return null;
  const current = withPendingRevision(project);
  const verifiedStack = project.repositories.flatMap((link) => link.repository.detectedStack ?? []);
  const proposals = run?.resultFr ? buildProposals(current, { fr: run.resultFr, en: run.resultEn }, { verifiedStack }) : [];
  return { project, run, proposals, scope: runScope(project), revision: project.revision };
}

/**
 * Applies the selected proposals (atomic revision check). The proposals are
 * recomputed against the current content; keys absent from them are ignored.
 */
export async function applyProjectAiProposals(projectId, runId, keys, expectedRevision) {
  const view = await projectAiView(projectId);
  if (!view?.run || view.run.id !== runId || !view.run.resultFr) throw new AiRunError("Propositions introuvables : relancez l'IA.", "not_found");
  if (view.project.revision !== expectedRevision) throw new RevisionConflictError();
  const chosen = view.proposals.filter((proposal) => keys.includes(proposal.key));
  if (!chosen.length) return { revision: view.project.revision, applied: 0 };
  const current = withPendingRevision(view.project);
  const patch = applySelection(current, chosen, chosen.map((proposal) => proposal.key));
  const data = {};
  for (const key of Object.keys(snapshotRevision(current))) if (key !== "images") data[key] = key in patch ? patch[key] : current[key];
  const revision = await saveProjectContent(prisma, view.project, {
    data,
    display: {},
    disclosureConfirmedAt: view.project.disclosureConfirmedAt,
    expected: expectedRevision,
  });
  await prisma.aiRun.update({
    where: { id: runId },
    data: { appliedFields: [...new Set([...(view.run.appliedFields ?? []), ...chosen.map((proposal) => proposal.key)])], ...(view.run.status === "ready" ? { status: "applied" } : {}) },
  });
  return { revision, applied: chosen.length, pending: view.project.status === "published" };
}
