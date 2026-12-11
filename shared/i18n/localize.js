import { defaultLocale } from "./config.js";
import { frenchTypography, mapStrings } from "./typography.js";
import { sanitizeTranslation } from "./translatable.js";

/**
 * Content is stored in French in the regular columns; English translations live
 * in an optional `en` JSON column. Only the keys allowed by the entity's
 * translation spec (shared/i18n/translatable.js) are merged; any other key is
 * ignored. A key missing from the translation falls back to the French value,
 * so a partially translated entry never renders empty.
 */
function mergeTranslation(base, translation) {
  if (!translation) return base;
  const result = { ...base };
  for (const [key, value] of Object.entries(translation)) {
    const current = base?.[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      result[key] = mergeTranslation(current && typeof current === "object" && !Array.isArray(current) ? current : {}, value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

/**
 * @param {object | null | undefined} entity
 * @param {string} locale
 * @param {Record<string, unknown>} spec  allowed translation keys (TRANSLATION_SPECS.*)
 */
export function localize(entity, locale, spec) {
  if (!entity) return entity;
  const { en, ...base } = entity;
  if (locale === defaultLocale) return mapStrings(base, frenchTypography);
  return mergeTranslation(base, sanitizeTranslation(en, spec));
}

export function localizeAll(entities, locale, spec) {
  return (entities ?? []).map((entity) => localize(entity, locale, spec));
}
