/**
 * Calendar rules of appearance events. Convention: start INCLUDED, end
 * EXCLUDED, in the local wall time of the event zone (site zone by default).
 * A day-only date means 00:00 local time.
 *
 * Rule kinds (stored as JSON):
 * - { kind: "range", start: "YYYY-MM-DDTHH:mm", end: "YYYY-MM-DDTHH:mm" }   one dated period
 * - { kind: "annual", start: "MM-DD", end: "MM-DD" }                        every year; end ≤ start = crosses 31 December
 * - { kind: "easter", startOffset: -2, endOffset: 2, adjustments: { "2027": "2027-03-28" } }
 *       days relative to Gregorian Easter Sunday (end excluded); an editorial adjustment replaces the computed Sunday for a year
 * - { kind: "dates", ranges: [{ start: "YYYY-MM-DD", end: "YYYY-MM-DD" }] } dates entered and validated year by year (mobile holidays without a rule)
 */
import { gregorianEaster } from "./easter.js";
import { addDays, parseLocal, parseMonthDay, zonedParts, zonedToInstant } from "./zoned-time.js";

export const RULE_KINDS = Object.freeze({
  range: "Période datée",
  annual: "Chaque année (dates fixes)",
  easter: "Pâques (calculée chaque année)",
  dates: "Dates saisies par année",
});

const MAX_RANGES = 40;

/**
 * Validates and normalises a rule; returns { ok, rule } or { ok: false, error }.
 * @param {unknown} input
 */
export function normalizeRule(input) {
  const rule = input && typeof input === "object" ? input : {};
  switch (rule.kind) {
    case "range": {
      const start = parseLocal(rule.start);
      const end = parseLocal(rule.end);
      if (!start || !end) return { ok: false, error: "Dates de début et de fin invalides." };
      if (toKey(end) <= toKey(start)) return { ok: false, error: "La fin doit être postérieure au début (fin exclue)." };
      return { ok: true, rule: { kind: "range", start: format(start, true), end: format(end, true) } };
    }
    case "annual": {
      const start = parseMonthDay(rule.start);
      const end = parseMonthDay(rule.end);
      if (!start || !end) return { ok: false, error: "Dates annuelles invalides (format MM-JJ)." };
      if (start.month === end.month && start.day === end.day) return { ok: false, error: "Le début et la fin annuels doivent différer." };
      return { ok: true, rule: { kind: "annual", start: md(start), end: md(end) } };
    }
    case "easter": {
      const startOffset = Number(rule.startOffset ?? 0);
      const endOffset = Number(rule.endOffset ?? 1);
      if (![startOffset, endOffset].every(Number.isInteger) || startOffset < -60 || endOffset > 60 || endOffset <= startOffset) {
        return { ok: false, error: "Décalages autour de Pâques invalides (fin exclue, au plus 60 jours)." };
      }
      const adjustments = {};
      for (const [year, value] of Object.entries(rule.adjustments ?? {})) {
        const date = parseLocal(value);
        if (!/^\d{4}$/.test(year) || !date || String(date.year) !== year) return { ok: false, error: `Ajustement de Pâques ${year} invalide.` };
        adjustments[year] = format(date, false);
      }
      return { ok: true, rule: { kind: "easter", startOffset, endOffset, adjustments } };
    }
    case "dates": {
      const list = Array.isArray(rule.ranges) ? rule.ranges.slice(0, MAX_RANGES) : [];
      const ranges = [];
      for (const item of list) {
        const start = parseLocal(item?.start);
        const end = parseLocal(item?.end);
        if (!start || !end || toKey(end) <= toKey(start)) return { ok: false, error: "Chaque période saisie doit avoir une fin postérieure au début." };
        ranges.push({ start: format(start, false), end: format(end, false) });
      }
      if (!ranges.length) return { ok: false, error: "Saisissez au moins une période." };
      return { ok: true, rule: { kind: "dates", ranges } };
    }
    default:
      return { ok: false, error: "Type de règle inconnu." };
  }
}

const pad = (value) => String(value).padStart(2, "0");
const md = ({ month, day }) => `${pad(month)}-${pad(day)}`;
const format = (date, withTime) => `${date.year}-${pad(date.month)}-${pad(date.day)}${withTime ? `T${pad(date.hour ?? 0)}:${pad(date.minute ?? 0)}` : ""}`;
const toKey = (date) => date.year * 1e8 + date.month * 1e6 + date.day * 1e4 + (date.hour ?? 0) * 100 + (date.minute ?? 0);

function isLeap(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Civil date of an annual MM-DD in a year (29 February → null in common years). */
function annualDate(monthDay, year) {
  if (monthDay.month === 2 && monthDay.day === 29 && !isLeap(year)) return null;
  return { year, month: monthDay.month, day: monthDay.day };
}

/**
 * Occurrences of a rule overlapping the years [fromYear, toYear], as instants.
 * @returns {{ start: number, end: number, year: number }[]}
 */
export function occurrences(rule, timeZone, fromYear, toYear) {
  const result = [];
  const at = (date) => zonedToInstant(date, timeZone);
  switch (rule?.kind) {
    case "range": {
      const start = parseLocal(rule.start);
      const end = parseLocal(rule.end);
      if (start && end) result.push({ start: at(start), end: at(end), year: start.year });
      break;
    }
    case "annual": {
      const start = parseMonthDay(rule.start);
      const end = parseMonthDay(rule.end);
      if (!start || !end) break;
      const crosses = end.month * 100 + end.day <= start.month * 100 + start.day;
      for (let year = fromYear - 1; year <= toYear; year += 1) {
        const from = annualDate(start, year);
        const to = annualDate(end, crosses ? year + 1 : year);
        if (from && to) result.push({ start: at(from), end: at(to), year });
      }
      break;
    }
    case "easter": {
      for (let year = fromYear; year <= toYear; year += 1) {
        const adjusted = parseLocal(rule.adjustments?.[String(year)]);
        const sunday = adjusted ?? gregorianEaster(year);
        result.push({ start: at(addDays(sunday, rule.startOffset ?? 0)), end: at(addDays(sunday, rule.endOffset ?? 1)), year });
      }
      break;
    }
    case "dates": {
      for (const range of rule.ranges ?? []) {
        const start = parseLocal(range.start);
        const end = parseLocal(range.end);
        if (start && end) result.push({ start: at(start), end: at(end), year: start.year });
      }
      break;
    }
    default:
      break;
  }
  return result.filter((occurrence) => occurrence.end > occurrence.start).sort((a, b) => a.start - b.start);
}

/** Occurrences around an instant (previous, current and next year in the zone). */
export function occurrencesAround(rule, timeZone, instant) {
  const { year } = zonedParts(instant, timeZone);
  return occurrences(rule, timeZone, year - 1, year + 1);
}

/** Human description of a rule, in French (admin). */
export function describeRule(rule) {
  switch (rule?.kind) {
    case "range":
      return `Du ${rule.start.replace("T", " à ")} au ${rule.end.replace("T", " à ")} (fin exclue)`;
    case "annual":
      return `Chaque année du ${rule.start.split("-").reverse().join("/")} au ${rule.end.split("-").reverse().join("/")} (fin exclue)`;
    case "easter": {
      const days = (offset) => (offset === 0 ? "le dimanche de Pâques" : `${Math.abs(offset)} j ${offset < 0 ? "avant" : "après"} Pâques`);
      const adjusted = Object.keys(rule.adjustments ?? {});
      return `De ${days(rule.startOffset)} à ${days(rule.endOffset)} (fin exclue), calcul grégorien${adjusted.length ? `, ajusté pour ${adjusted.join(", ")}` : ""}`;
    }
    case "dates":
      return `${rule.ranges.length} période(s) saisie(s) : ${rule.ranges.map((range) => `${range.start} → ${range.end}`).join(", ")}`;
    default:
      return "Règle inconnue";
  }
}

/**
 * Year celebrated by a New Year occurrence, from its start (not from "now"),
 * so 31 December and 1 January of the same occurrence show the same year:
 * an occurrence starting in the second half of a year announces the next one,
 * one starting in the first half belongs to its own year.
 * @param {number} instant  start of the resolved occurrence (or "now" for an override without period)
 * @param {string} timeZone
 */
export function celebratedYear(instant, timeZone) {
  const { year, month } = zonedParts(instant, timeZone);
  return month >= 7 ? year + 1 : year;
}
