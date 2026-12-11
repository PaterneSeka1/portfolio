"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth/current-user";
import { prisma } from "../prisma";
import { Prisma } from "../generated/prisma/client";
import { parseProjectForm } from "../../features/projects/domain/project-form.js";
import {
  RevisionConflictError,
  createProjectDraft,
  discardPendingRevision,
  nextDisclosure,
  publishProject,
  restorePreviousRevision,
  saveProjectContent,
  setProjectStatus,
} from "../../features/projects/server/project-writes.js";
import { deleteFilesIfUnreferenced } from "../../features/media/server/references.js";

const STATUSES = ["draft", "published", "archived"];
const STATUS_MESSAGES = {
  draft: "Réalisation repassée en brouillon.",
  published: "Réalisation publiée.",
  archived: "Réalisation archivée : elle n'apparaît plus sur le site.",
};

function revalidateAll(id) {
  revalidatePath("/", "layout");
  revalidatePath("/admin/projets");
  if (id) revalidatePath(`/admin/projets/${id}`);
}

/** Files are cleaned after the transaction; a failure is logged and stays visible in the orphan report. */
async function cleanupFiles(refs) {
  if (!refs?.length) return;
  const result = await deleteFilesIfUnreferenced(prisma, refs).catch((error) => ({ failed: [{ error: error?.message }] }));
  if (result.failed?.length) console.error("[projects] file cleanup incomplete:", result.failed.length);
}

const conflictResult = (error, extra = {}) => ({ error: error.message, conflict: true, at: Date.now(), ...extra });

/**
 * Creates or updates a project from the editor.
 * intent: "draft" (save as draft), "publish", "save" (keep status), "preview"
 * (save, then open preview) or "autosave" (silent save, never publishes).
 * A published project is never changed by a save: edits are stored in
 * `pendingRevision` and only "publish" applies them, atomically.
 * Every update requires the revision the form was based on (`revision`) and
 * fails with a conflict if the project changed since (audit S08).
 * `mutation` echoes the client edit counter the request carries, so the
 * editor knows exactly which edits a response acknowledges (audit ADM-04).
 */
export async function saveProjectAction(id, prevState, formData) {
  await requireAdmin();
  const intent = String(formData.get("intent") || "save");
  const silent = intent === "autosave";
  const mutation = Number(formData.get("mutation")) || 0;
  const base = { intent, silent, mutation };
  const current = id ? await prisma.project.findUnique({ where: { id } }) : null;
  if (id && !current) return { ...base, error: "Réalisation introuvable.", at: Date.now() };

  const parsed = parseProjectForm(formData, { current });
  if (!parsed.ok) {
    return { ...base, error: "Certains champs sont à corriger avant d'enregistrer.", fieldErrors: parsed.fieldErrors, at: Date.now() };
  }
  const { data, display } = parsed;

  const clash = await prisma.project.findUnique({ where: { slug: data.slug }, select: { id: true } });
  if (clash && clash.id !== id) {
    return {
      ...base,
      error: "Ce slug est déjà utilisé.",
      fieldErrors: { slug: "Ce slug est déjà utilisé par une autre réalisation : choisissez-en un autre." },
      at: Date.now(),
    };
  }

  const confirmDisclosure = formData.get("disclosureConfirmed") === "on";

  if (!id) {
    const saved = await createProjectDraft(prisma, data, {
      featured: display.featured,
      order: display.order,
      disclosureConfirmedAt: confirmDisclosure ? new Date() : null,
    });
    revalidateAll(saved.id);
    redirect(`/admin/projets/${saved.id}?created=${intent === "preview" ? "preview" : "1"}`);
  }

  const expected = formData.has("revision") ? Number(formData.get("revision")) : NaN;
  const disclosureConfirmedAt = nextDisclosure(current, data, confirmDisclosure);

  try {
    if (intent === "publish") {
      const result = await publishProject(prisma, id, { data, display, confirmDisclosure, expected });
      if (!result.ok) {
        // Nothing is lost: the edits are kept (as pending revision or draft), publication is refused.
        const revision = await saveProjectContent(prisma, current, { data, display, disclosureConfirmedAt: result.disclosureConfirmedAt, expected });
        revalidateAll(id);
        return { ...base, error: "Publication impossible pour l'instant :", issues: result.issues, at: Date.now(), revision };
      }
      revalidateAll(id);
      await cleanupFiles(result.removedFiles);
      return {
        ...base,
        success: true,
        message: current.status === "published" ? "Modifications publiées." : "Réalisation publiée.",
        status: "published",
        pending: false,
        revision: result.revision,
        previewUrl: `/work/${data.slug}?preview=1`,
        at: Date.now(),
      };
    }

    const revision = await saveProjectContent(prisma, current, {
      data,
      display,
      disclosureConfirmedAt,
      expected,
      toDraft: intent === "draft",
    });
    revalidateAll(id);
    const pending = current.status === "published";
    const message = pending
      ? "Modifications enregistrées en brouillon : la version en ligne n'a pas changé."
      : intent === "draft"
        ? "Brouillon enregistré."
        : "Modifications enregistrées.";
    return {
      ...base,
      success: true,
      message,
      status: current.status === "published" ? "published" : intent === "draft" ? "draft" : current.status,
      pending,
      revision,
      previewUrl: `/work/${pending ? current.slug : data.slug}?preview=1`,
      at: Date.now(),
    };
  } catch (error) {
    if (error instanceof RevisionConflictError) return conflictResult(error, base);
    throw error;
  }
}

/** Drops the pending edits (text and screenshots) of a published project. */
export async function discardPendingRevisionAction(id, expected) {
  await requireAdmin();
  try {
    const result = await discardPendingRevision(prisma, id, Number.isInteger(expected) ? expected : undefined);
    revalidateAll(id);
    await cleanupFiles(result.removedFiles);
    return { success: true, revision: result.revision };
  } catch (error) {
    if (error instanceof RevisionConflictError) return conflictResult(error);
    throw error;
  }
}

/** Prepares the version published before the last publication as a draft to review and publish. */
export async function restorePreviousRevisionAction(id, expected) {
  await requireAdmin();
  try {
    const result = await restorePreviousRevision(prisma, id, Number.isInteger(expected) ? expected : undefined);
    revalidateAll(id);
    return {
      success: true,
      revision: result.revision,
      message: result.removedPrivateLink
        ? "Version précédente préparée en brouillon. Son lien GitHub, devenu privé, a été retiré. Relisez puis publiez."
        : "Version précédente préparée en brouillon : relisez-la puis publiez pour la remettre en ligne.",
    };
  } catch (error) {
    if (error instanceof RevisionConflictError) return conflictResult(error);
    throw error;
  }
}

export async function setProjectStatusAction(id, status) {
  await requireAdmin();
  if (!STATUSES.includes(status)) return { error: "Statut inconnu." };
  try {
    const result = await setProjectStatus(prisma, id, status);
    if (!result.ok) return { error: `Publication impossible : ${result.issues[0].text}` };
  } catch (error) {
    if (error instanceof RevisionConflictError) return conflictResult(error);
    throw error;
  }
  revalidateAll(id);
  return { success: true, message: STATUS_MESSAGES[status] };
}

export async function toggleFeaturedProjectAction(id) {
  await requireAdmin();
  const project = await prisma.project.findUnique({ where: { id }, select: { featured: true } });
  if (!project) return { error: "Réalisation introuvable." };
  await prisma.project.update({ where: { id }, data: { featured: !project.featured } });
  revalidateAll(id);
  return { success: true, featured: !project.featured };
}

/** Moves a project one step up or down in the display order. */
export async function moveProjectAction(id, direction) {
  await requireAdmin();
  const projects = await prisma.project.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  const index = projects.findIndex((project) => project.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= projects.length) return { success: true };

  [projects[index], projects[target]] = [projects[target], projects[index]];
  await prisma.$transaction(
    projects.map((project, order) => prisma.project.update({ where: { id: project.id }, data: { order } }))
  );
  revalidateAll();
  return { success: true };
}

export async function deleteProjectAction(id) {
  await requireAdmin();
  // Repositories of the project become candidates again (not lost, not auto-linked).
  await prisma.projectDiscovery.updateMany({ where: { repository: { projects: { some: { projectId: id } } } }, data: { state: "new", changes: Prisma.DbNull } });
  const project = await prisma.project.delete({ where: { id }, include: { images: true } });
  // Files still used elsewhere (media library, profile, another project, revisions) are kept.
  await cleanupFiles(project.images.map((image) => image.url));
  revalidateAll();
  return { success: true };
}
