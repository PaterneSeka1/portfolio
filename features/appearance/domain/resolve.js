/**
 * Pure appearance resolver (lot 4), with injected clock.
 *
 * Public order: general switch-off → active manual override → scheduled event
 * of highest priority → normal theme.
 *
 * Stable tie-break between active events: higher priority, then the most
 * specific period (shorter occurrence), then the most recent start, then the
 * stable identifier (slug) in alphabetical order. Collisions are reported so
 * the admin can see them.
 *
 * `nextTransition` is the next instant where the decision may change (end or
 * start of an occurrence, expiry of the override). The server uses it to bound
 * its cache and the page to re-evaluate itself.
 */
import { isThemeKey } from "./themes.js";
import { occurrencesAround } from "./calendar.js";

export const MODES = Object.freeze({ auto: "Automatique (calendrier)", manual: "Manuel (dérogation)", off: "Désactivé (thème normal)" });

/**
 * @typedef {{ id: string, slug: string, title: string, status: string, theme: string, priority: number,
 *   rule: object, timezone?: string | null }} AppearanceEventInput
 * @typedef {{ theme: string, eventId?: string | null, until?: string | Date | null }} OverrideInput
 */

const toTime = (value) => (value === null || value === undefined || value === "" ? null : new Date(value).getTime());

/** Ranking of active candidates (see header). */
export function compareCandidates(a, b) {
  return (
    b.event.priority - a.event.priority ||
    a.end - a.start - (b.end - b.start) ||
    b.start - a.start ||
    String(a.event.slug).localeCompare(String(b.event.slug))
  );
}

/**
 * @param {{ now: number | Date, timezone: string, mode?: string, override?: OverrideInput | null, events?: AppearanceEventInput[] }} input
 */
export function resolveAppearance({ now, timezone, mode = "auto", override = null, events = [] }) {
  const instant = typeof now === "number" ? now : new Date(now).getTime();
  const boundaries = [];
  const base = { timezone, now: instant, mode };

  if (mode === "off") {
    return { ...base, theme: "normal", event: null, source: "off", reason: "Thèmes événementiels désactivés : le thème normal s'applique.", candidates: [], collisions: [], nextTransition: null };
  }

  let overrideExpired = false;
  if (mode === "manual" && override && isThemeKey(override.theme)) {
    const until = toTime(override.until);
    if (until === null || until > instant) {
      const event = override.eventId ? events.find((item) => item.id === override.eventId) ?? null : null;
      return {
        ...base,
        theme: override.theme,
        event,
        source: "override",
        reason: until ? `Dérogation manuelle jusqu'au ${new Date(until).toISOString()}.` : "Dérogation manuelle sans date de fin.",
        candidates: [],
        collisions: [],
        nextTransition: until,
      };
    }
    overrideExpired = true;
  }

  const candidates = [];
  for (const event of events) {
    if (event.status !== "active" || !isThemeKey(event.theme)) continue;
    const zone = event.timezone || timezone;
    for (const occurrence of occurrencesAround(event.rule, zone, instant)) {
      if (occurrence.start > instant) boundaries.push(occurrence.start);
      if (occurrence.end > instant) boundaries.push(occurrence.end);
      if (occurrence.start <= instant && instant < occurrence.end) candidates.push({ event, start: occurrence.start, end: occurrence.end });
    }
  }
  candidates.sort(compareCandidates);
  const winner = candidates[0] ?? null;
  const nextTransition = boundaries.length ? Math.min(...boundaries) : null;
  const collisions = candidates.slice(1).map((candidate) => ({
    eventId: candidate.event.id,
    title: candidate.event.title,
    samePriority: candidate.event.priority === winner.event.priority,
  }));
  const prefix = overrideExpired ? "Dérogation expirée, retour au calendrier. " : "";

  if (!winner) {
    return { ...base, theme: "normal", event: null, source: "default", reason: `${prefix}Aucun événement en cours : thème normal.`, candidates: [], collisions: [], nextTransition };
  }
  return {
    ...base,
    theme: winner.event.theme,
    event: winner.event,
    source: "event",
    activeFrom: winner.start,
    activeUntil: winner.end,
    reason: `${prefix}« ${winner.event.title} » est en cours (priorité ${winner.event.priority})${collisions.length ? `, devant ${collisions.length} autre(s) événement(s)` : ""}.`,
    candidates: candidates.map((candidate) => ({ eventId: candidate.event.id, title: candidate.event.title, priority: candidate.event.priority, start: candidate.start, end: candidate.end })),
    collisions,
    nextTransition,
  };
}

/**
 * Overlaps between active events over a year, with the winner of each overlap
 * (admin warning). Pure; uses the same ranking as the resolver.
 */
export function findOverlaps(events, timezone, year) {
  const spans = [];
  for (const event of events) {
    if (event.status !== "active" || !isThemeKey(event.theme)) continue;
    const zone = event.timezone || timezone;
    for (const occurrence of occurrencesAround(event.rule, zone, Date.UTC(year, 6, 1))) spans.push({ event, start: occurrence.start, end: occurrence.end });
  }
  const yearStart = Date.UTC(year, 0, 1);
  const yearEnd = Date.UTC(year + 1, 0, 1);
  const overlaps = [];
  for (let i = 0; i < spans.length; i += 1) {
    for (let j = i + 1; j < spans.length; j += 1) {
      const a = spans[i];
      const b = spans[j];
      if (a.event.id === b.event.id) continue;
      const start = Math.max(a.start, b.start);
      const end = Math.min(a.end, b.end);
      if (start >= end || end <= yearStart || start >= yearEnd) continue;
      const [winner, loser] = [a, b].sort(compareCandidates);
      overlaps.push({ start, end, winner: winner.event.id, winnerTitle: winner.event.title, loser: loser.event.id, loserTitle: loser.event.title, samePriority: a.event.priority === b.event.priority });
    }
  }
  return overlaps.sort((x, y) => x.start - y.start);
}
