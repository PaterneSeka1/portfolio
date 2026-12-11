/**
 * AI proposals of a project page, field by field (pure, no I/O).
 *
 * - Each proposal shows the current value ("avant"), the proposed one
 *   ("après") and whether it fills an empty field or replaces a written one.
 *   Filling is preselected; replacing a human text never is.
 * - Verified technologies (detected in every linked repository) are kept even
 *   when the model omits them (audit ADM-07).
 * - Claims that must be checked by a human (role, results, collaboration,
 *   challenges, decisions) are flagged "à vérifier".
 */
import { CASE_STUDY_FIELDS } from "../../../lib/admin/form-fields.js";

const isBlank = (value) => (Array.isArray(value) ? value.length === 0 : value === null || value === undefined || String(value).trim() === "");
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

const CHECK_KEYS = new Set(["role", "collaboration", "results", "challenges", "decisions", "users"]);
const CASE_LABELS = Object.fromEntries(CASE_STUDY_FIELDS.map((field) => [field.key, field.label]));

/** Technologies proposed by the model, completed with the verified ones it omitted. */
export function mergeTechnologies(verified = [], proposed = [], max = 12) {
  const result = [];
  const seen = new Set();
  for (const item of [...(proposed ?? []), ...(verified ?? [])]) {
    if (typeof item !== "string" || !item.trim()) continue;
    const key = item.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item.trim());
  }
  return result.slice(0, Math.max(max, (verified ?? []).length));
}

/**
 * @param {object} current   project as the editor shows it (pending revision applied)
 * @param {{ fr: object | null, en: object | null }} result
 * @param {{ verifiedStack?: string[] }} [options]
 * @returns {{ key: string, label: string, group: string, before: unknown, after: unknown, mode: "fill" | "replace", check: boolean }[]}
 */
export function buildProposals(current, { fr, en }, { verifiedStack = [] } = {}) {
  const proposals = [];
  if (!fr) return proposals;
  const push = (key, label, group, before, after, check = false) => {
    if (isBlank(after) || same(before, after)) return;
    proposals.push({ key, label, group, before: before ?? null, after, mode: isBlank(before) ? "fill" : "replace", check });
  };

  push("title", "Nom du projet", "Général", current.title, fr.title);
  push("summary", "Description courte", "Général", current.summary, fr.summary);
  push("technologies", "Technologies", "Général", current.technologies, mergeTechnologies([...(current.technologies ?? []), ...verifiedStack], fr.technologies));
  push("seoTitle", "Titre SEO", "SEO", current.seoTitle, fr.seoTitle);
  push("seoDescription", "Description SEO", "SEO", current.seoDescription, fr.seoDescription);
  for (const [key, value] of Object.entries(fr.caseStudy ?? {})) {
    if (!CASE_LABELS[key]) continue;
    push(`caseStudy.${key}`, CASE_LABELS[key], "Étude de cas", current.caseStudy?.[key], value, CHECK_KEYS.has(key));
  }
  if (en) {
    const currentEn = current.en && typeof current.en === "object" ? current.en : {};
    for (const key of ["title", "summary", "seoTitle", "seoDescription"]) {
      push(`en.${key}`, `${key === "title" ? "Name" : key === "summary" ? "Short description" : key === "seoTitle" ? "SEO title" : "SEO description"} (EN)`, "Version anglaise", currentEn[key], en[key]);
    }
    for (const [key, value] of Object.entries(en.caseStudy ?? {})) {
      if (!CASE_LABELS[key]) continue;
      push(`en.caseStudy.${key}`, `${CASE_LABELS[key]} (EN)`, "Version anglaise", currentEn.caseStudy?.[key], value, CHECK_KEYS.has(key));
    }
  }
  return proposals;
}

/**
 * Patch of editable fields applying the selected proposals on top of `current`.
 * Only the chosen keys change; JSON objects (caseStudy, en) are merged.
 */
export function applySelection(current, proposals, keys) {
  const wanted = new Set(keys);
  const patch = {};
  let caseStudy = null;
  let en = null;
  for (const proposal of proposals) {
    if (!wanted.has(proposal.key)) continue;
    const [root, child, grandChild] = proposal.key.split(".");
    if (root === "caseStudy") {
      caseStudy = caseStudy ?? { ...(current.caseStudy ?? {}) };
      caseStudy[child] = proposal.after;
    } else if (root === "en") {
      en = en ?? { ...(current.en && typeof current.en === "object" ? current.en : {}) };
      if (child === "caseStudy") en.caseStudy = { ...(en.caseStudy ?? {}), [grandChild]: proposal.after };
      else en[child] = proposal.after;
    } else {
      patch[root] = proposal.after;
    }
  }
  if (caseStudy) patch.caseStudy = caseStudy;
  if (en) patch.en = en;
  return patch;
}
