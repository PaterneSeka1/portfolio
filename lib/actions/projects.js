"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth/current-user";
import { prisma } from "../prisma";
import { Prisma } from "../generated/prisma/client";
import { projectSchema } from "../validation/project";
import { CASE_STUDY_SPEC, PROJECT_EN_SPEC, csv, readFields } from "../admin/form-fields";
import { deleteUploadedFile } from "../storage";
import {
  needsDisclosure,
  publicationCheck,
  revisionToData,
  sanitizeContexts,
  sanitizeParticipation,
  snapshotRevision,
} from "../project-editorial";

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

function parse(formData) {
  const raw = Object.fromEntries(formData.entries());
  return projectSchema.safeParse({
    title: raw.title ?? "",
    slug: raw.slug ?? "",
    category: raw.category,
    visibility: raw.visibility,
    summary: raw.summary ?? "",
    technologies: raw.technologies ?? "",
    publicUrl: raw.publicUrl ?? "",
    githubUrl: raw.githubUrl ?? "",
    ctaLabel: raw.ctaLabel ?? "",
    ctaHref: raw.ctaHref ?? "",
    featured: raw.featured === "on",
    order: raw.order === "" || raw.order === undefined ? 0 : raw.order,
    seoTitle: raw.seoTitle ?? "",
    seoDescription: raw.seoDescription ?? "",
  });
}

function toData(parsed, formData) {
  const caseStudyEn = readFields(formData, CASE_STUDY_SPEC, "en_cs_");
  const en = readFields(formData, PROJECT_EN_SPEC, "en_");
  const translation = en || caseStudyEn ? { ...(en ?? {}), ...(caseStudyEn ? { caseStudy: caseStudyEn } : {}) } : null;

  return {
    title: parsed.title,
    slug: parsed.slug,
    category: parsed.category,
    visibility: parsed.visibility,
    summary: parsed.summary,
    technologies: csv(parsed.technologies),
    publicUrl: parsed.publicUrl || null,
    githubUrl: parsed.githubUrl || null,
    ctaLabel: parsed.ctaLabel || "Discutons-en",
    ctaHref: parsed.ctaHref || `/contact?project=${parsed.slug}`,
    featured: parsed.featured,
    order: parsed.order,
    seoTitle: parsed.seoTitle || null,
    seoDescription: parsed.seoDescription || null,
    caseStudy: readFields(formData, CASE_STUDY_SPEC, "cs_") ?? {},
    en: translation ?? Prisma.DbNull,
    contexts: sanitizeContexts(formData.getAll("contexts")),
    participation: sanitizeParticipation(formData.get("participation")),
    periodStart: monthToDate(formData.get("periodStart")),
    periodEnd: monthToDate(formData.get("periodEnd")),
    organization: String(formData.get("organization") ?? "").trim().slice(0, 120) || null,
    showOrganization: formData.get("showOrganization") === "on",
    showScreenshots: formData.has("showScreenshots") ? formData.get("showScreenshots") === "on" : true,
  };
}

/** "2024-03" (input type=month) -> first day of the month, UTC. */
function monthToDate(value) {
  const match = String(value ?? "").match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return new Date(Date.UTC(Number(match[1]), month - 1, 1));
}

/** JSON columns need Prisma.DbNull instead of null. */
function forPrisma(data) {
  const result = { ...data };
  for (const key of ["en", "caseStudy"]) if (result[key] === null) result[key] = Prisma.DbNull;
  return result;
}

/** URLs of linked private repositories: a public page must never link to them. */
async function privateRepoUrls(projectId) {
  if (!projectId) return [];
  const links = await prisma.projectRepository.findMany({
    where: { projectId, repository: { isPrivate: true } },
    select: { repository: { select: { htmlUrl: true } } },
  });
  return links.map((link) => link.repository.htmlUrl);
}

async function checkFor(projectId, data, { disclosureConfirmedAt }) {
  const [imagesCount, privateUrls] = await Promise.all([
    projectId ? prisma.projectImage.count({ where: { projectId } }) : 0,
    privateRepoUrls(projectId),
  ]);
  const enValue = data.en === Prisma.DbNull ? null : data.en;
  return publicationCheck({
    ...data,
    en: enValue,
    imagesCount,
    privateRepoUrls: privateUrls,
    privateRepository: privateUrls.length > 0,
    disclosureConfirmedAt,
  });
}

/**
 * Creates or updates a project from the editor.
 * intent: "draft" (save as draft), "publish", "save" (keep status), "preview"
 * (save, then open preview) or "autosave" (silent save, never publishes).
 * A published project is never changed by a save: edits are stored in
 * `pendingRevision` and only "publish" applies them, atomically.
 */
export async function saveProjectAction(id, prevState, formData) {
  await requireAdmin();
  const intent = String(formData.get("intent") || "save");
  const silent = intent === "autosave";
  const parsed = parse(formData);

  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(
      Object.entries(parsed.error.flatten().fieldErrors).map(([key, messages]) => [key, messages?.[0]])
    );
    return { error: "Certains champs sont à corriger avant d'enregistrer.", fieldErrors, intent, silent, at: Date.now() };
  }

  const clash = await prisma.project.findUnique({ where: { slug: parsed.data.slug }, select: { id: true } });
  if (clash && clash.id !== id) {
    return {
      error: "Ce slug est déjà utilisé.",
      fieldErrors: { slug: "Ce slug est déjà utilisé par une autre réalisation : choisissez-en un autre." },
      intent,
      silent,
      at: Date.now(),
    };
  }

  const data = toData(parsed.data, formData);
  const display = { featured: data.featured, order: data.order };
  delete data.featured;
  delete data.order;
  const confirmDisclosure = formData.get("disclosureConfirmed") === "on";

  if (!id) {
    const last = await prisma.project.aggregate({ _max: { order: true } });
    const saved = await prisma.project.create({
      data: {
        ...data,
        ...display,
        status: "draft",
        order: display.order || (last._max.order ?? -1) + 1,
        disclosureConfirmedAt: confirmDisclosure ? new Date() : null,
      },
      select: { id: true },
    });
    revalidateAll(saved.id);
    redirect(`/admin/projets/${saved.id}?created=${intent === "preview" ? "preview" : "1"}`);
  }

  const current = await prisma.project.findUnique({ where: { id } });
  if (!current) return { error: "Réalisation introuvable.", at: Date.now() };

  // Two tabs editing the same project: the older one must reload instead of overwriting.
  const expected = Number(formData.get("revision"));
  if (Number.isFinite(expected) && formData.has("revision") && expected !== current.revision) {
    return {
      error: "Cette réalisation a été modifiée ailleurs (autre onglet ou appareil). Rechargez la page pour récupérer la dernière version.",
      conflict: true,
      intent,
      silent,
      at: Date.now(),
    };
  }

  const disclosureConfirmedAt = confirmDisclosure
    ? current.disclosureConfirmedAt ?? new Date()
    : needsDisclosure({ ...current, ...data }) ? null : current.disclosureConfirmedAt;

  const publishing = intent === "publish";
  if (publishing) {
    const check = await checkFor(id, data, { disclosureConfirmedAt });
    if (!check.ok) {
      // Nothing is lost: the edits are kept (as revision or draft), publication is refused.
      await saveWithoutPublishing(current, data, display, disclosureConfirmedAt);
      revalidateAll(id);
      return { error: "Publication impossible pour l'instant :", issues: check.issues, intent, at: Date.now(), revision: current.revision + 1 };
    }
  }

  let saved;
  if (publishing) {
    saved = await prisma.$transaction(async (tx) => {
      const live = await tx.project.findUnique({ where: { id } });
      return tx.project.update({
        where: { id },
        data: forPrisma({
          ...data,
          ...display,
          status: "published",
          disclosureConfirmedAt,
          reviewReason: null,
          pendingRevision: Prisma.DbNull,
          pendingRevisionAt: null,
          // Keep the version being replaced for a one-step restore.
          previousRevision: live.status === "published" ? snapshotRevision(live) : live.previousRevision ?? Prisma.DbNull,
          publishedAt: new Date(),
          revision: { increment: 1 },
        }),
        select: { id: true, slug: true, status: true, revision: true },
      });
    });
  } else {
    if (intent === "draft" && current.status !== "published") data.status = "draft";
    saved = await saveWithoutPublishing(current, data, display, disclosureConfirmedAt);
  }

  revalidateAll(saved.id);
  const pending = saved.status === "published" && !publishing;
  const message = publishing
    ? current.status === "published"
      ? "Modifications publiées."
      : "Réalisation publiée."
    : pending
      ? "Modifications enregistrées en brouillon : la version en ligne n'a pas changé."
      : intent === "draft"
        ? "Brouillon enregistré."
        : "Modifications enregistrées.";
  return {
    success: true,
    message,
    intent,
    silent,
    status: saved.status,
    pending,
    revision: saved.revision,
    previewUrl: `/work/${pending ? current.slug : saved.slug}?preview=1`,
    at: Date.now(),
  };
}

/** Draft: columns updated. Published: edits stored as pending revision, live page untouched. */
async function saveWithoutPublishing(current, data, display, disclosureConfirmedAt) {
  if (current.status === "published") {
    const revision = { ...data, en: data.en === Prisma.DbNull ? null : data.en };
    delete revision.status;
    return prisma.project.update({
      where: { id: current.id },
      data: {
        ...display,
        disclosureConfirmedAt,
        pendingRevision: snapshotRevision({ ...current, ...revision }),
        pendingRevisionAt: new Date(),
        revision: { increment: 1 },
      },
      select: { id: true, slug: true, status: true, revision: true },
    });
  }
  return prisma.project.update({
    where: { id: current.id },
    data: forPrisma({ ...data, ...display, disclosureConfirmedAt, revision: { increment: 1 } }),
    select: { id: true, slug: true, status: true, revision: true },
  });
}

/** Drops the pending edits of a published project. */
export async function discardPendingRevisionAction(id) {
  await requireAdmin();
  await prisma.project.update({ where: { id }, data: { pendingRevision: Prisma.DbNull, pendingRevisionAt: null, revision: { increment: 1 } } });
  revalidateAll(id);
  return { success: true };
}

/** Puts back the version published before the last publication (swap, so it can be undone). */
export async function restorePreviousRevisionAction(id) {
  await requireAdmin();
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project?.previousRevision) return { error: "Aucune version précédente à restaurer." };
  const restored = revisionToData(project.previousRevision);
  const clash = await prisma.project.findFirst({ where: { slug: restored.slug, NOT: { id } }, select: { id: true } });
  if (clash) return { error: "Le slug de la version précédente est utilisé par une autre réalisation." };
  await prisma.project.update({
    where: { id },
    data: forPrisma({ ...restored, previousRevision: snapshotRevision(project), revision: { increment: 1 } }),
  });
  revalidateAll(id);
  return { success: true };
}

export async function setProjectStatusAction(id, status) {
  await requireAdmin();
  if (!STATUSES.includes(status)) return { error: "Statut inconnu." };
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return { error: "Réalisation introuvable." };
  if (status === "published" && project.status !== "published") {
    const check = await checkFor(id, project, { disclosureConfirmedAt: project.disclosureConfirmedAt });
    if (!check.ok) return { error: `Publication impossible : ${check.issues[0].text}` };
  }
  await prisma.project.update({
    where: { id },
    data: { status, ...(status === "published" && project.status !== "published" ? { publishedAt: new Date() } : {}) },
  });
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
  // Files reused elsewhere (media library, another project) are kept.
  for (const image of project.images) {
    const [images, media] = await Promise.all([
      prisma.projectImage.count({ where: { url: image.url } }),
      prisma.media.count({ where: { url: image.url } }),
    ]);
    if (images + media === 0) await deleteUploadedFile(image.url).catch(() => null);
  }
  revalidateAll();
  return { success: true };
}
