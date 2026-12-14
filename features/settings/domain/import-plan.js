/**
 * Validation of a data import before any write (audit S10, S04).
 *
 * - Versioned format: exports declare `format` (1 or 2 accepted, 2 current).
 * - Strict per-entity allowlists: unknown keys are dropped, types and bounds
 *   checked, URLs validated, translations reduced to their translatable keys.
 * - Editorial rules re-applied: a project imported as published must pass the
 *   current publication check, otherwise it is imported as a draft and
 *   reported. Revision snapshots are not imported (they would bypass checks).
 * - The result is a plan (what will be replaced, issues found) shown to the
 *   admin before the transaction; nothing is written when it has errors.
 * Pure module: no Prisma, no Next.
 */
import { z } from "zod";
import { TRANSLATION_SPECS, sanitizeTranslation } from "@/shared/i18n/translatable.js";
import { publicationCheck, sanitizeContexts, sanitizeParticipation } from "@/features/projects/domain/editorial.js";

function seoLengthWarnings(item, label, warnings) {
  for (const [key, max] of Object.entries(SEO_RECOMMENDED)) {
    const length = item?.[key]?.length ?? 0;
    if (length > max) warnings.push(`${label} : ${key === "seoTitle" ? "titre" : "description"} SEO de ${length} caractères (${max} recommandés), à raccourcir après l'import.`);
  }
}

export const SUPPORTED_FORMATS = [1, 2];
export const CURRENT_FORMAT = 2;
const MAX_ITEMS = 500;

const str = (max) => z.string().max(max);
/**
 * SEO lengths are editorial recommendations (70 / 170, enforced by the forms), not storage
 * limits: a backup holding a longer value written earlier (seed, older version) must still be
 * restorable. The import keeps a hard cap and reports the overflow as a warning.
 */
export const SEO_RECOMMENDED = { seoTitle: 70, seoDescription: 170 };
const SEO_HARD_CAP = { seoTitle: 200, seoDescription: 500 };
const optStr = (max) => z.string().max(max).nullish().transform((value) => (value === undefined ? undefined : value || null));
const httpUrl = z
  .string()
  .max(500)
  .refine((value) => /^https?:\/\/[^\s]+\.[^\s]+/.test(value), "URL invalide");
const fileRef = z
  .string()
  .max(500)
  .refine((value) => /^(https:\/\/[^\s]+|\/(uploads|projects)\/[^\s]+|\/[A-Za-z0-9._-]+\.(png|jpe?g|webp|svg|pdf)|private:[A-Za-z0-9-]+\.(png|jpg|webp|svg|pdf))$/.test(value), "Référence de fichier invalide");
const optUrl = httpUrl.nullish().transform((value) => value ?? null);
const optFile = fileRef.nullish().transform((value) => value ?? null);
const date = z
  .union([z.string(), z.date()])
  .nullish()
  .transform((value, ctx) => {
    if (value === null || value === undefined || value === "") return null;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({ code: "custom", message: "Date invalide" });
      return z.NEVER;
    }
    return parsed;
  });
const strings = (maxItems, maxLength) => z.array(z.string().max(maxLength)).max(maxItems).default([]);
const order = z.coerce.number().int().min(0).max(100000).default(0);

const profileSchema = z.object({
  name: str(120),
  title: str(160),
  tagline: optStr(240),
  promise: str(600),
  location: str(160),
  available: z.boolean().default(true),
  availabilityLabel: str(160),
  email: z.string().email().max(200),
  phone: optStr(40),
  whatsapp: optStr(40),
  github: optUrl,
  linkedin: optUrl,
  cvUrl: optFile,
  heroPhoto: optFile,
  en: z.unknown().optional(),
});

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const brandSchema = z.object({
  logoUrl: optFile,
  faviconUrl: optFile,
  colorNavy: hex.optional(),
  colorInstitutional: hex.optional(),
  colorAccent: hex.optional(),
  colorGrayLight: hex.optional(),
  fontHeading: str(60).optional(),
  fontBody: str(60).optional(),
  ogImage: optFile,
});

const settingsSchema = z.object({
  seoTitle: optStr(SEO_HARD_CAP.seoTitle),
  seoDescription: optStr(SEO_HARD_CAP.seoDescription),
  ogImage: optFile,
  contactEmail: z.string().email().max(200).nullish().transform((value) => value ?? null),
  contactPhone: optStr(40),
  analyticsId: optStr(60),
  domain: optStr(200),
  maintenanceMode: z.boolean().default(false),
});

const expertiseSchema = z.object({
  title: str(160),
  description: str(2000),
  icon: str(60),
  technologies: strings(40, 80),
  order,
  visible: z.boolean().default(true),
  en: z.unknown().optional(),
});

const skillSchema = z.object({
  category: str(80),
  name: str(80),
  icon: optStr(60),
  order,
  visible: z.boolean().default(true),
  learning: z.boolean().default(false),
  en: z.unknown().optional(),
});

const experienceSchema = z.object({
  company: str(160),
  role: str(160),
  period: optStr(80),
  startDate: date,
  endDate: date,
  current: z.boolean().default(false),
  location: optStr(160),
  description: optStr(4000),
  technologies: strings(40, 80),
  missions: strings(40, 600),
  order,
  published: z.boolean().default(true),
  en: z.unknown().optional(),
});

const imageSchema = z.object({
  url: fileRef,
  alt: optStr(200),
  order,
  caption: optStr(200),
  device: z.enum(["desktop", "mobile"]).nullish().transform((value) => value ?? null),
  private: z.boolean().default(false),
  width: z.number().int().positive().max(20000).nullish().transform((value) => value ?? null),
  height: z.number().int().positive().max(20000).nullish().transform((value) => value ?? null),
});

const caseStudySchema = z.record(z.string().max(40), z.union([z.string().max(6000), z.array(z.string().max(600)).max(40)])).default({});

const projectSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{10,40}$/i).optional(),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(80),
  title: str(120).min(1),
  category: z.enum(["business", "saas", "website", "ai"]),
  visibility: z.enum(["public", "private"]),
  summary: str(400).default(""),
  technologies: strings(40, 80),
  publicUrl: optUrl,
  githubUrl: optUrl,
  ctaLabel: str(60).default("Discutons-en"),
  ctaHref: z
    .string()
    .max(300)
    .refine((value) => (value.startsWith("/") && !value.startsWith("//")) || /^https?:\/\//.test(value), "Lien invalide")
    .optional(),
  featured: z.boolean().default(false),
  order,
  status: z.enum(["draft", "published", "archived"]).optional(),
  published: z.boolean().optional(),
  seoTitle: optStr(SEO_HARD_CAP.seoTitle),
  seoDescription: optStr(SEO_HARD_CAP.seoDescription),
  caseStudy: caseStudySchema.nullish().transform((value) => value ?? {}),
  en: z.unknown().optional(),
  contexts: z.array(z.string()).max(10).default([]),
  participation: z.string().nullish(),
  periodStart: date,
  periodEnd: date,
  organization: optStr(120),
  showOrganization: z.boolean().default(false),
  showScreenshots: z.boolean().default(true),
  disclosureConfirmedAt: date,
  origin: z.enum(["manual", "github"]).default("manual"),
  heroRank: z.number().int().min(1).max(3).nullish().transform((value) => value ?? null),
  publishedAt: date,
  images: z.array(imageSchema).max(60).default([]),
});

const ENTITY_SCHEMAS = {
  expertises: [expertiseSchema, "expertise"],
  skills: [skillSchema, "skill"],
  experiences: [experienceSchema, "experience"],
};

const issuePath = (issue) => issue.path.join(".");

function validateOne(schema, value, label, errors) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    for (const issue of parsed.error.issues.slice(0, 3)) errors.push(`${label} — ${issuePath(issue) || "objet"} : ${issue.message}`);
    return null;
  }
  return parsed.data;
}

/**
 * @param {unknown} payload  parsed JSON of the file
 * @param {{ currentCounts?: Record<string, number> }} [context]
 * @returns {{ ok: boolean, errors: string[], warnings: string[], data: object, summary: { key: string, label: string, incoming: number, current: number | null }[] }}
 */
export function planImport(payload, { currentCounts = {} } = {}) {
  const errors = [];
  const warnings = [];
  const data = {};
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: false, errors: ["Ce fichier ne ressemble pas à un export du portfolio."], warnings, data, summary: [] };
  }
  const format = payload.format === undefined ? 1 : payload.format;
  if (!SUPPORTED_FORMATS.includes(format)) {
    return { ok: false, errors: [`Format d'export ${String(format)} non pris en charge (formats acceptés : ${SUPPORTED_FORMATS.join(", ")}).`], warnings, data, summary: [] };
  }
  if (!["profile", "projects", "experiences", "expertises", "skills"].some((key) => key in payload)) {
    return { ok: false, errors: ["Ce fichier ne ressemble pas à un export du portfolio."], warnings, data, summary: [] };
  }

  if (payload.profile) {
    const profile = validateOne(profileSchema, payload.profile, "Profil", errors);
    if (profile) data.profile = { ...profile, en: sanitizeTranslation(profile.en, TRANSLATION_SPECS.profile) };
  }
  if (payload.brand) data.brand = validateOne(brandSchema, payload.brand, "Identité visuelle", errors) ?? undefined;
  if (payload.settings) data.settings = validateOne(settingsSchema, payload.settings, "Paramètres", errors) ?? undefined;
  seoLengthWarnings(data.settings, "Paramètres", warnings);

  for (const [key, [schema, spec]] of Object.entries(ENTITY_SCHEMAS)) {
    if (payload[key] === undefined) continue;
    if (!Array.isArray(payload[key]) || payload[key].length > MAX_ITEMS) {
      errors.push(`${key} : liste attendue (${MAX_ITEMS} éléments maximum).`);
      continue;
    }
    data[key] = payload[key]
      .map((item, index) => validateOne(schema, item, `${key}[${index}]`, errors))
      .filter(Boolean)
      .map((item) => ({ ...item, en: sanitizeTranslation(item.en, TRANSLATION_SPECS[spec]) }));
  }

  if (payload.projects !== undefined) {
    if (!Array.isArray(payload.projects) || payload.projects.length > MAX_ITEMS) {
      errors.push(`projects : liste attendue (${MAX_ITEMS} éléments maximum).`);
    } else {
      const slugs = new Set();
      data.projects = [];
      payload.projects.forEach((item, index) => {
        const project = validateOne(projectSchema, item, `Réalisation ${item?.slug ?? index + 1}`, errors);
        if (!project) return;
        if (slugs.has(project.slug)) {
          errors.push(`Réalisation ${project.slug} : slug en double dans le fichier.`);
          return;
        }
        slugs.add(project.slug);
        const status = project.status ?? (project.published ? "published" : "draft");
        const cleaned = {
          ...project,
          status,
          ctaHref: project.ctaHref || `/contact?project=${project.slug}`,
          en: sanitizeTranslation(project.en, TRANSLATION_SPECS.project),
          contexts: sanitizeContexts(project.contexts),
          participation: sanitizeParticipation(project.participation),
          // Revision snapshots are never imported: they could restore content that bypasses the checks.
          pendingRevision: null,
          previousRevision: null,
        };
        delete cleaned.published;
        if (status === "published") {
          const check = publicationCheck({ ...cleaned, imagesCount: cleaned.images.length });
          if (!check.ok) {
            cleaned.status = "draft";
            warnings.push(`Réalisation ${project.slug} importée en brouillon : ${check.issues.map((issue) => issue.text).join(" ")}`);
          }
        }
        seoLengthWarnings(cleaned, `Réalisation ${project.slug}`, warnings);
        data.projects.push(cleaned);
      });
    }
  }
  if (payload.github !== undefined) data.github = payload.github && typeof payload.github === "object" ? payload.github : null;

  const LABELS = { profile: "Profil", brand: "Identité visuelle", settings: "Paramètres", expertises: "Expertises", skills: "Compétences", experiences: "Expériences", projects: "Réalisations" };
  const summary = Object.keys(LABELS)
    .filter((key) => data[key] !== undefined)
    .map((key) => ({
      key,
      label: LABELS[key],
      incoming: Array.isArray(data[key]) ? data[key].length : 1,
      current: currentCounts[key] ?? null,
    }));
  if (format < CURRENT_FORMAT) warnings.push("Ancien format d'export : les associations GitHub ne peuvent pas être restaurées.");
  return { ok: errors.length === 0, errors: errors.slice(0, 50), warnings, data, summary };
}
