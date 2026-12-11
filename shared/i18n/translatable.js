/**
 * Translatable fields of each public entity (allowlist).
 *
 * The English translation lives in an `en` JSON column. Only the keys listed
 * here may ever be merged into a localized entity, written by a form or kept by
 * an import: an `en.organization`, `en.images`, `en.status` or any other
 * internal key is ignored, so a translation can never reintroduce data that the
 * public projection hides (audit S04).
 */
import {
  CASE_STUDY_SPEC,
  EXPERIENCE_EN_SPEC,
  EXPERTISE_EN_SPEC,
  PROFILE_EN_SPEC,
  PROJECT_EN_SPEC,
  SKILL_EN_SPEC,
} from "@/shared/forms/form-fields.js";

/** Nested objects are described by a nested spec (e.g. project.caseStudy). */
export const TRANSLATION_SPECS = Object.freeze({
  project: Object.freeze({ ...PROJECT_EN_SPEC, caseStudy: CASE_STUDY_SPEC }),
  profile: Object.freeze({ ...PROFILE_EN_SPEC }),
  expertise: Object.freeze({ ...EXPERTISE_EN_SPEC }),
  experience: Object.freeze({ ...EXPERIENCE_EN_SPEC }),
  skill: Object.freeze({ ...SKILL_EN_SPEC }),
});

const MAX_TEXT = 6000;
const MAX_ITEMS = 40;

function cleanValue(kind, value) {
  if (kind === "text") {
    return typeof value === "string" && value.trim() ? value.slice(0, MAX_TEXT) : undefined;
  }
  if (kind === "lines" || kind === "csv") {
    if (!Array.isArray(value)) return undefined;
    const items = value.filter((item) => typeof item === "string" && item.trim()).slice(0, MAX_ITEMS).map((item) => item.slice(0, 600));
    return items.length ? items : undefined;
  }
  return undefined;
}

/**
 * Keeps only the allowed keys of a translation, with the expected types.
 * Returns null when nothing usable remains.
 * @param {unknown} translation
 * @param {Record<string, string | Record<string, string>>} spec
 */
export function sanitizeTranslation(translation, spec) {
  if (!translation || typeof translation !== "object" || Array.isArray(translation) || !spec) return null;
  const result = {};
  for (const [key, kind] of Object.entries(spec)) {
    const value = translation[key];
    if (kind && typeof kind === "object") {
      const nested = sanitizeTranslation(value, kind);
      if (nested) result[key] = nested;
      continue;
    }
    const cleaned = cleanValue(kind, value);
    if (cleaned !== undefined) result[key] = cleaned;
  }
  return Object.keys(result).length ? result : null;
}
