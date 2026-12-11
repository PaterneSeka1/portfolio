/**
 * Project form contract (pure, no Next/Prisma): turns the editor FormData into
 * the editable fields of a project, and maps a draft (form, GitHub, AI) to the
 * persisted columns through a single function, so every creation path stores
 * the same fields (audit ADM-05, ADM-06).
 */
import { projectDraftSchema } from "../../../lib/validation/project.js";
import { CASE_STUDY_SPEC, PROJECT_EN_SPEC, csv, readCheckbox, readFields } from "../../../lib/admin/form-fields.js";
import { REVISION_FIELDS, sanitizeContexts, sanitizeParticipation } from "../../../lib/project-editorial.js";
import { TRANSLATION_SPECS, sanitizeTranslation } from "../../../lib/i18n/translatable.js";

/** "2024-03" (input type=month) -> first day of the month, UTC. */
export function monthToDate(value) {
  const match = String(value ?? "").match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return new Date(Date.UTC(Number(match[1]), month - 1, 1));
}

const text = (formData, name) => {
  const value = formData.get(name);
  return value === null ? "" : String(value);
};

/**
 * Parses the editor form.
 * @param {FormData} formData
 * @param {{ current?: object | null }} [options] current stored project, used for fields the form did not render
 * @returns {{ ok: true, data: object, display: { featured: boolean, order: number } } | { ok: false, fieldErrors: Record<string, string> }}
 */
export function parseProjectForm(formData, { current = null } = {}) {
  const parsed = projectDraftSchema.safeParse({
    title: text(formData, "title"),
    slug: text(formData, "slug"),
    category: formData.get("category") ?? undefined,
    visibility: formData.get("visibility") ?? undefined,
    summary: text(formData, "summary"),
    technologies: text(formData, "technologies"),
    publicUrl: text(formData, "publicUrl"),
    githubUrl: text(formData, "githubUrl"),
    ctaLabel: text(formData, "ctaLabel"),
    ctaHref: text(formData, "ctaHref"),
    featured: readCheckbox(formData, "featured", current?.featured ?? false),
    order: formData.get("order") === null || formData.get("order") === "" ? (current?.order ?? 0) : formData.get("order"),
    seoTitle: text(formData, "seoTitle"),
    seoDescription: text(formData, "seoDescription"),
  });
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(
      Object.entries(parsed.error.flatten().fieldErrors).map(([key, messages]) => [key, messages?.[0]])
    );
    return { ok: false, fieldErrors };
  }
  const fields = parsed.data;
  const caseStudyEn = readFields(formData, CASE_STUDY_SPEC, "en_cs_");
  const en = readFields(formData, PROJECT_EN_SPEC, "en_");
  const translation = sanitizeTranslation({ ...(en ?? {}), ...(caseStudyEn ? { caseStudy: caseStudyEn } : {}) }, TRANSLATION_SPECS.project);

  const data = {
    title: fields.title,
    slug: fields.slug,
    category: fields.category,
    visibility: fields.visibility,
    summary: fields.summary,
    technologies: csv(fields.technologies),
    publicUrl: fields.publicUrl || null,
    githubUrl: fields.githubUrl || null,
    ctaLabel: fields.ctaLabel || "Discutons-en",
    ctaHref: fields.ctaHref || `/contact?project=${fields.slug}`,
    seoTitle: fields.seoTitle || null,
    seoDescription: fields.seoDescription || null,
    caseStudy: readFields(formData, CASE_STUDY_SPEC, "cs_") ?? {},
    en: translation,
    contexts: sanitizeContexts(formData.getAll("contexts")),
    participation: sanitizeParticipation(formData.get("participation")),
    periodStart: monthToDate(formData.get("periodStart")),
    periodEnd: monthToDate(formData.get("periodEnd")),
    organization: text(formData, "organization").trim().slice(0, 120) || null,
    showOrganization: readCheckbox(formData, "showOrganization", current?.showOrganization ?? false),
    // Explicit contract (audit ADM-01): rendered + unchecked = false; not rendered = keep the stored value.
    showScreenshots: readCheckbox(formData, "showScreenshots", current?.showScreenshots ?? true),
  };
  return { ok: true, data, display: { featured: fields.featured, order: fields.order } };
}

/**
 * Persisted columns of a new project, from any draft source (editor, GitHub
 * prefill, AI). Every revision field is mapped explicitly; nothing generated is
 * silently dropped (e.g. `seoTitle`).
 * @param {object} draft
 */
export function projectCreateData(draft) {
  const data = {};
  for (const field of REVISION_FIELDS) {
    if (draft[field] !== undefined) data[field] = draft[field];
  }
  data.title = String(draft.title ?? "").slice(0, 120);
  data.summary = String(draft.summary ?? "").slice(0, 400);
  data.technologies = Array.isArray(draft.technologies) ? draft.technologies.filter((item) => typeof item === "string" && item.trim()).slice(0, 40) : [];
  data.ctaLabel = draft.ctaLabel || "Discutons-en";
  data.ctaHref = draft.ctaHref || `/contact?project=${draft.slug}`;
  data.caseStudy = draft.caseStudy && typeof draft.caseStudy === "object" ? draft.caseStudy : {};
  data.en = sanitizeTranslation(draft.en, TRANSLATION_SPECS.project);
  data.seoTitle = draft.seoTitle ? String(draft.seoTitle).slice(0, 70) : null;
  data.seoDescription = draft.seoDescription ? String(draft.seoDescription).slice(0, 170) : null;
  data.contexts = sanitizeContexts(draft.contexts ?? []);
  data.participation = sanitizeParticipation(draft.participation);
  data.showOrganization = Boolean(draft.showOrganization);
  data.showScreenshots = draft.showScreenshots !== false;
  return data;
}
