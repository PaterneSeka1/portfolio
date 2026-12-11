"use server";

/**
 * Project AI runs, step by step (audit ADM-07): start (with private consent),
 * advance (resumable), cancel, apply the selected proposals. Each call stays
 * within the page time budget; the client calls `advance` again until the run
 * is ready, partial or failed.
 */
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/current-user";
import { isGroqConfigured } from "../ai/groq.js";
import {
  AiRunError,
  advanceProjectAiRun,
  applyProjectAiProposals,
  cancelProjectAiRun,
  projectAiView,
  startProjectAiRun,
} from "../../features/ai/server/project-ai.js";
import { RevisionConflictError } from "../../features/projects/server/project-writes.js";

const CONFLICT = "La fiche a été modifiée ailleurs : rechargez la page avant d'utiliser l'IA.";

/** Serializable view for the panel (no snapshot, no raw sources). */
function present(view) {
  if (!view) return { error: "Réalisation introuvable." };
  const run = view.run
    ? {
        id: view.run.id,
        status: view.run.status,
        step: view.run.step,
        model: view.run.model,
        promptVersion: view.run.promptVersion,
        baseRevision: view.run.baseRevision,
        sources: view.run.sources ?? [],
        appliedFields: view.run.appliedFields ?? [],
        error: view.run.error,
        warning: view.run.warning,
        startedAt: view.run.startedAt?.toISOString?.() ?? null,
        finishedAt: view.run.finishedAt?.toISOString?.() ?? null,
        hasEnglish: Boolean(view.run.resultEn),
      }
    : null;
  return {
    configured: isGroqConfigured(),
    revision: view.revision,
    published: view.project.status === "published",
    stale: Boolean(run && run.baseRevision !== view.revision && run.status !== "applied"),
    scope: view.scope,
    run,
    proposals: view.proposals,
  };
}

function failure(error) {
  if (error instanceof RevisionConflictError) return { error: CONFLICT, conflict: true };
  if (error instanceof AiRunError) return { error: error.message, code: error.code };
  console.error("[ai]", error);
  return { error: "Action IA impossible pour le moment." };
}

export async function projectAiViewAction(projectId) {
  await requireAdmin();
  return present(await projectAiView(String(projectId)));
}

export async function startProjectAiAction(projectId, expectedRevision, { consentPrivate = false } = {}) {
  await requireAdmin();
  try {
    const run = await startProjectAiRun(String(projectId), Number(expectedRevision), { consentPrivate: consentPrivate === true });
    await advanceProjectAiRun(run.id);
    return present(await projectAiView(String(projectId)));
  } catch (error) {
    return failure(error);
  }
}

export async function advanceProjectAiAction(projectId, runId) {
  await requireAdmin();
  try {
    await advanceProjectAiRun(String(runId));
    return present(await projectAiView(String(projectId)));
  } catch (error) {
    return failure(error);
  }
}

export async function cancelProjectAiAction(projectId, runId) {
  await requireAdmin();
  await cancelProjectAiRun(String(runId));
  return present(await projectAiView(String(projectId)));
}

export async function applyProjectAiAction(projectId, runId, keys, expectedRevision) {
  await requireAdmin();
  try {
    const list = Array.isArray(keys) ? keys.filter((key) => typeof key === "string").slice(0, 80) : [];
    const result = await applyProjectAiProposals(String(projectId), String(runId), list, Number(expectedRevision));
    revalidatePath("/admin/projets");
    revalidatePath(`/admin/projets/${projectId}`);
    return { success: true, ...result };
  } catch (error) {
    return failure(error);
  }
}
