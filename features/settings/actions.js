"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/current-user";
import { prisma } from "@/server/db/prisma";
import { Prisma } from "@/server/db/generated/prisma/client";
import { planImport } from "./domain/import-plan.js";

// Prisma rejects a plain null for optional JSON columns.
const jsonNulls = (data, keys) =>
  Object.fromEntries(Object.entries(data).map(([k, v]) => [k, keys.includes(k) && v === null ? Prisma.DbNull : v]));

/** French SEO texts of the home page (English ones come from the site dictionary). */
export async function updateSeoAction(prevState, formData) {
  await requireAdmin();
  const seoTitle = String(formData.get("seoTitle") ?? "").trim();
  const seoDescription = String(formData.get("seoDescription") ?? "").trim();
  const fieldErrors = {};
  if (seoTitle.length > 70)
    fieldErrors.seoTitle = "Le titre doit tenir en 70 caractères pour ne pas être coupé dans Google.";
  if (seoDescription.length > 170) fieldErrors.seoDescription = "La description doit tenir en 170 caractères.";
  if (seoDescription && seoDescription.length < 50)
    fieldErrors.seoDescription = "Une description utile fait au moins 50 caractères.";
  if (Object.keys(fieldErrors).length)
    return { error: "Certains champs sont à corriger.", fieldErrors, at: Date.now() };

  const data = { seoTitle: seoTitle || null, seoDescription: seoDescription || null };
  await prisma.siteSettings.upsert({ where: { id: "site" }, update: data, create: { id: "site", ...data } });
  revalidatePath("/", "layout");
  return { success: true, message: "Référencement mis à jour.", at: Date.now() };
}

export async function exportDataAction() {
  await requireAdmin();

  const [profile, brand, settings, expertises, skills, experiences, projects, repositoryLinks, exclusions, githubSettings] = await Promise.all([
    prisma.profile.findUnique({ where: { id: "profile" } }),
    prisma.brandSettings.findUnique({ where: { id: "brand" } }),
    prisma.siteSettings.findUnique({ where: { id: "site" } }),
    prisma.expertise.findMany({ orderBy: { order: "asc" } }),
    prisma.skill.findMany({ orderBy: { order: "asc" } }),
    prisma.experience.findMany({ orderBy: { order: "asc" } }),
    prisma.project.findMany({ orderBy: { order: "asc" }, include: { images: true } }),
    // GitHub: identifiers of the associations only. Accounts and tokens are NEVER exported.
    prisma.projectRepository.findMany({
      select: { projectId: true, role: true, isPrimary: true, linkedBy: true, repository: { select: { githubId: true, fullName: true, name: true, ownerLogin: true, ownerType: true, htmlUrl: true, isPrivate: true } } },
    }),
    prisma.projectDiscovery.findMany({
      where: { OR: [{ state: "ignored" }, { confirmedAt: { not: null } }, { dismissedFields: { isEmpty: false } }] },
      select: { state: true, ignoreReason: true, confirmedAt: true, dismissedFields: true, repository: { select: { githubId: true, fullName: true, name: true, ownerLogin: true, ownerType: true, htmlUrl: true, isPrivate: true } } },
    }),
    prisma.gitHubSyncState.findUnique({ where: { id: "github" }, select: { autoSync: true, includeForks: true } }),
  ]);

  return {
    format: 2,
    exportedAt: new Date().toISOString(),
    profile,
    brand,
    settings,
    expertises,
    skills,
    experiences,
    projects,
    github: { settings: githubSettings, repositoryLinks, exclusions },
  };
}

const REPO_KEYS = ["githubId", "fullName", "name", "ownerLogin", "ownerType", "htmlUrl", "isPrivate"];

/** Repository referenced by an export: reuses the synced row, or keeps a minimal one until the next sync. */
async function ensureRepository(tx, repo) {
  if (!repo?.githubId || !/^\d{1,20}$/.test(String(repo.githubId))) return null;
  const data = Object.fromEntries(REPO_KEYS.filter((key) => repo[key] !== undefined).map((key) => [key, repo[key]]));
  const existing = await tx.gitHubRepository.findUnique({ where: { githubId: String(repo.githubId) } });
  if (existing) return existing;
  if (!data.fullName || !data.htmlUrl || !/^https:\/\/github\.com\//.test(data.htmlUrl)) return null;
  return tx.gitHubRepository.create({
    data: { ...data, githubId: String(repo.githubId), name: data.name ?? data.fullName.split("/")[1], ownerLogin: data.ownerLogin ?? data.fullName.split("/")[0], ownerType: data.ownerType ?? "User", isPrivate: Boolean(data.isPrivate), needsEnrich: true },
  });
}


const MAX_IMPORT_BYTES = 8 * 1024 * 1024;

async function currentCounts() {
  const [profile, brand, settings, expertises, skills, experiences, projects] = await Promise.all([
    prisma.profile.count(),
    prisma.brandSettings.count(),
    prisma.siteSettings.count(),
    prisma.expertise.count(),
    prisma.skill.count(),
    prisma.experience.count(),
    prisma.project.count(),
  ]);
  return { profile, brand, settings, expertises, skills, experiences, projects };
}

/**
 * Import of an export file (audit S10). Two steps:
 * - mode "preview": validates everything and returns the plan (replacements,
 *   warnings, errors), without any write;
 * - mode "apply": validates again, then replaces the content in one
 *   transaction (rolled back entirely on failure).
 * Note: an export holds data and file references, not the files themselves.
 */
export async function importDataAction(prevState, formData) {
  await requireAdmin();
  const mode = formData.get("mode") === "apply" ? "apply" : "preview";

  const file = formData.get("file");
  if (!file || file.size === 0) return { error: "Choisissez un fichier d'export (.json).", at: Date.now() };
  if (file.size > MAX_IMPORT_BYTES) return { error: "Fichier trop volumineux pour un export du portfolio (8 Mo maximum).", at: Date.now() };

  let raw;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    return { error: "Ce fichier n'est pas un JSON valide.", at: Date.now() };
  }

  const plan = planImport(raw, { currentCounts: await currentCounts() });
  if (!plan.ok) {
    return { error: "Import impossible : le fichier contient des données invalides. Rien n'a été modifié.", issues: plan.errors, warnings: plan.warnings, at: Date.now() };
  }
  if (mode === "preview") {
    return { preview: true, summary: plan.summary, warnings: plan.warnings, at: Date.now() };
  }
  const payload = plan.data;

  try {
    await prisma.$transaction(async (tx) => {
      if (payload.profile) {
        const rest = jsonNulls(payload.profile, ["en"]);
        await tx.profile.upsert({ where: { id: "profile" }, update: rest, create: { id: "profile", ...rest } });
      }
      if (payload.brand) {
        await tx.brandSettings.upsert({ where: { id: "brand" }, update: payload.brand, create: { id: "brand", ...payload.brand } });
      }
      if (payload.settings) {
        await tx.siteSettings.upsert({ where: { id: "site" }, update: payload.settings, create: { id: "site", ...payload.settings } });
      }
      if (Array.isArray(payload.expertises)) {
        await tx.expertise.deleteMany();
        for (const item of payload.expertises) await tx.expertise.create({ data: jsonNulls(item, ["en"]) });
      }
      if (Array.isArray(payload.skills)) {
        await tx.skill.deleteMany();
        for (const item of payload.skills) await tx.skill.create({ data: jsonNulls(item, ["en"]) });
      }
      if (Array.isArray(payload.experiences)) {
        await tx.experience.deleteMany();
        for (const item of payload.experiences) await tx.experience.create({ data: jsonNulls(item, ["en"]) });
      }
      if (Array.isArray(payload.projects)) {
        await tx.projectImage.deleteMany();
        await tx.project.deleteMany();
        for (const item of payload.projects) {
          const { images, id, ...fields } = item;
          // Ids are kept (format 2) so that GitHub associations can be restored.
          await tx.project.create({
            data: {
              ...(id ? { id } : {}),
              ...jsonNulls(fields, ["en", "caseStudy", "pendingRevision", "previousRevision"]),
              images: { create: images.map((image) => ({ ...image, isLive: true })) },
            },
          });
        }
        // Associations whose project no longer exists became candidates again.
        await tx.projectDiscovery.updateMany({ where: { state: "linked" }, data: { state: "new" } });
      }
      const github = payload.github;
      if (github && typeof github === "object") {
        if (github.settings && typeof github.settings === "object") {
          const data = {};
          if (typeof github.settings.autoSync === "boolean") data.autoSync = github.settings.autoSync;
          if (typeof github.settings.includeForks === "boolean") data.includeForks = github.settings.includeForks;
          await tx.gitHubSyncState.upsert({ where: { id: "github" }, update: data, create: { id: "github", ...data } });
        }
        for (const link of Array.isArray(github.repositoryLinks) ? github.repositoryLinks : []) {
          const project = await tx.project.findUnique({ where: { id: String(link.projectId ?? "") }, select: { id: true } });
          const repo = project && (await ensureRepository(tx, link.repository));
          if (!repo) continue;
          await tx.projectRepository.upsert({
            where: { repositoryId: repo.id },
            update: { projectId: project.id, role: String(link.role ?? "other").slice(0, 20), isPrimary: Boolean(link.isPrimary) },
            create: { projectId: project.id, repositoryId: repo.id, role: String(link.role ?? "other").slice(0, 20), isPrimary: Boolean(link.isPrimary), linkedBy: link.linkedBy === "auto" ? "auto" : "manual" },
          });
          await tx.projectDiscovery.upsert({
            where: { repositoryId: repo.id },
            update: { state: "linked" },
            create: { repositoryId: repo.id, state: "linked", qualification: "unproven", reasons: [{ code: "import", text: "Association restaurée depuis une sauvegarde." }] },
          });
        }
        for (const exclusion of Array.isArray(github.exclusions) ? github.exclusions : []) {
          const repo = await ensureRepository(tx, exclusion.repository);
          if (!repo) continue;
          const data = {
            ...(exclusion.state === "ignored" ? { state: "ignored", ignoredAt: new Date(), ignoreReason: exclusion.ignoreReason ? String(exclusion.ignoreReason).slice(0, 120) : null } : {}),
            ...(exclusion.confirmedAt ? { confirmedAt: new Date(exclusion.confirmedAt) } : {}),
            dismissedFields: Array.isArray(exclusion.dismissedFields) ? exclusion.dismissedFields.map(String).slice(0, 20) : [],
          };
          const linked = await tx.projectRepository.count({ where: { repositoryId: repo.id } });
          if (linked) delete data.state;
          await tx.projectDiscovery.upsert({
            where: { repositoryId: repo.id },
            update: data,
            create: { repositoryId: repo.id, qualification: "unproven", reasons: [{ code: "import", text: "Restauré depuis une sauvegarde." }], state: "candidate", ...data },
          });
        }
      }
    });
  } catch (error) {
    console.error("Import failed:", error);
    return {
      error: "L'import a échoué : aucune donnée n'a été modifiée. Vérifiez que le fichier provient de cet export.",
      at: Date.now(),
    };
  }

  revalidatePath("/", "layout");
  return {
    success: true,
    message: plan.warnings.length ? `Import terminé avec ${plan.warnings.length} remarque(s) : voir le détail.` : "Import terminé : le contenu a été remplacé.",
    warnings: plan.warnings,
    at: Date.now(),
  };
}
