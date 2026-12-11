/**
 * Editorial rules of a project page, shared by the admin and the server
 * actions (pure functions, no I/O).
 *
 * - A published project is never modified by a save: edits go to
 *   `pendingRevision` until "Publier les modifications".
 * - Publishing requires a valid page and an explicit disclosure confirmation
 *   for private / professional / organisation projects.
 * - Editorial states (new, to complete, ready, changes…) are computed, so
 *   ProjectStatus keeps its three values.
 */

import { effectiveImages, liveImageList, pendingImageList } from "../features/projects/domain/revision-images.js";

/** Fields covered by a revision (display settings like order/featured/hero stay immediate). */
export const REVISION_FIELDS = [
  "title",
  "slug",
  "category",
  "visibility",
  "summary",
  "technologies",
  "publicUrl",
  "githubUrl",
  "ctaLabel",
  "ctaHref",
  "seoTitle",
  "seoDescription",
  "caseStudy",
  "en",
  "contexts",
  "participation",
  "periodStart",
  "periodEnd",
  "organization",
  "showOrganization",
  "showScreenshots",
];

export const PROJECT_CONTEXTS = [
  { value: "personal", label: "Personnel", en: "Personal" },
  { value: "professional", label: "Professionnel", en: "Professional" },
  { value: "collaborative", label: "Collaboratif", en: "Collaborative" },
  { value: "open_source", label: "Open source", en: "Open source" },
  { value: "associative", label: "Associatif", en: "Non-profit" },
  { value: "scout", label: "Scout", en: "Scouting" },
  { value: "academic", label: "Académique", en: "Academic" },
  { value: "other", label: "Autre", en: "Other" },
];

export const PROJECT_PARTICIPATIONS = [
  { value: "", label: "Non précisé" },
  { value: "solo", label: "Réalisé seul" },
  { value: "team", label: "Réalisé en équipe" },
  { value: "contribution", label: "Contribution à un projet existant" },
];

const CONTEXT_VALUES = new Set(PROJECT_CONTEXTS.map((context) => context.value));
const PARTICIPATION_VALUES = new Set(["solo", "team", "contribution"]);

export const sanitizeContexts = (values) => [...new Set((values ?? []).map(String).filter((value) => CONTEXT_VALUES.has(value)))];
export const sanitizeParticipation = (value) => (PARTICIPATION_VALUES.has(String(value)) ? String(value) : null);

const toJsonValue = (value) => (value instanceof Date ? value.toISOString() : value === undefined ? null : value);

/**
 * Snapshot of the revision fields of a project (JSON-safe). When the project
 * rows are given (`project.images`), the ordered public screenshot list is
 * captured too, so screenshots follow the same publication cycle as the text.
 * An explicit `imageList` (pending selection) takes precedence.
 */
export function snapshotRevision(project, { imageList } = {}) {
  const snapshot = Object.fromEntries(REVISION_FIELDS.map((field) => [field, toJsonValue(project?.[field])]));
  const images = imageList ?? (Array.isArray(project?.images) ? liveImageList(project.images) : null);
  if (images) snapshot.images = images;
  return snapshot;
}

/** Converts a stored revision back into Prisma data (dates restored). */
export function revisionToData(revision) {
  const data = {};
  for (const field of REVISION_FIELDS) {
    if (!(field in (revision ?? {}))) continue;
    const value = revision[field];
    data[field] = (field === "periodStart" || field === "periodEnd") && value ? new Date(value) : value;
  }
  return data;
}

/** The project as the editor / preview should show it: pending revision on top of the live one. */
export function withPendingRevision(project) {
  if (!project) return project;
  const list = pendingImageList(project);
  if (!project.pendingRevision && !list) return project;
  const merged = project.pendingRevision ? { ...project, ...revisionToData(project.pendingRevision) } : { ...project };
  if (Array.isArray(project.images)) merged.images = effectiveImages(project.images, list);
  return merged;
}

/** True when a published project has edits (text or screenshots) waiting for publication. */
export const hasPendingChanges = (project) => Boolean(project?.pendingRevision || pendingImageList(project));

const filled = (value) => (Array.isArray(value) ? value.length > 0 : Boolean(value && String(value).trim()));

/** Disclosure confirmation is required for anything that is not plainly personal and public. */
export function needsDisclosure(project) {
  return (
    project.visibility === "private" ||
    (project.contexts ?? []).includes("professional") ||
    Boolean(project.organization && project.organization.trim()) ||
    Boolean(project.privateRepository)
  );
}

/**
 * Blocking issues before publication and non-blocking warnings.
 * @param {object} project   editable fields (+ disclosureConfirmedAt, imagesCount, privateRepoUrls)
 */
export function publicationCheck(project) {
  const issues = [];
  const warnings = [];
  if (!filled(project.title) || project.title.trim().length < 3) issues.push({ key: "title", text: "Ajoutez un titre (3 caractères minimum)." });
  if (!filled(project.summary) || project.summary.trim().length < 20) issues.push({ key: "summary", text: "Ajoutez une description courte exploitable (20 caractères minimum)." });
  if (!project.category) issues.push({ key: "category", text: "Choisissez une catégorie." });
  if (!filled(project.technologies)) issues.push({ key: "technologies", text: "Indiquez au moins une technologie." });
  if (needsDisclosure(project) && !project.disclosureConfirmedAt) {
    issues.push({
      key: "disclosure",
      text: "Projet privé, professionnel ou d'organisation : confirmez que vous êtes autorisé à le présenter et qu'il ne contient ni donnée client, ni information confidentielle.",
    });
  }
  const privateUrls = (project.privateRepoUrls ?? []).map((url) => url.toLowerCase().replace(/\/+$/, ""));
  if (project.githubUrl && privateUrls.includes(project.githubUrl.toLowerCase().replace(/\/+$/, ""))) {
    issues.push({ key: "githubUrl", text: "Le lien GitHub pointe vers un dépôt privé : retirez-le avant de publier." });
  }
  if (["team", "contribution"].includes(project.participation) && !filled(project.caseStudy?.role)) {
    issues.push({ key: "role", text: "Projet collaboratif : décrivez votre rôle personnel (« Mon rôle ») pour distinguer votre travail de celui de l'équipe." });
  }
  const visual = ["business", "saas", "website"].includes(project.category);
  if (visual && !project.imagesCount) warnings.push({ key: "images", text: "Aucune capture : une illustration abstraite sera affichée à la place." });
  if (!filled(project.en?.summary)) warnings.push({ key: "english", text: "Pas de version anglaise : /en affichera le texte français." });
  if (!filled(project.caseStudy?.highlights)) warnings.push({ key: "highlights", text: "Ajoutez 2 à 4 points clés pour la carte du projet." });
  return { ok: issues.length === 0, issues, warnings };
}

export const EDITORIAL_STATES = {
  new: { label: "Nouveau", tone: "info" },
  to_complete: { label: "À compléter", tone: "warning" },
  ready: { label: "Prêt à publier", tone: "accent" },
  published: { label: "Publié", tone: "success" },
  changes: { label: "Modifications à valider", tone: "warning" },
  archived: { label: "Archivé", tone: "neutral" },
};

/** Computed editorial state shown in the admin lists. */
export function editorialState(project) {
  if (project.status === "archived") return "archived";
  if (project.status === "published") {
    return hasPendingChanges(project) || project.reviewReason || project.pendingChanges ? "changes" : "published";
  }
  if (project.origin === "github" && (project.revision ?? 0) === 0) return "new";
  return publicationCheck(project).ok ? "ready" : "to_complete";
}
