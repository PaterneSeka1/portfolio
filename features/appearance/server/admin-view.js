/**
 * Data of the admin page Apparence → Événements (server only): current
 * decision, simulation at a local date (site zone), annual calendar, overlaps.
 */
import { prisma } from "../../../lib/prisma";
import { decide, getAppearanceConfig, localToInstant, presentDecision } from "./appearance.js";
import { describeRule, occurrences } from "../domain/calendar.js";
import { findOverlaps } from "../domain/resolve.js";
import { localDateKey, zonedParts } from "../domain/zoned-time.js";

const pad = (value) => String(value).padStart(2, "0")
const localInput = (instant, timeZone) => {
  const p = zonedParts(instant, timeZone)
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`
}

/** @param {{ at?: unknown, year?: unknown }} query */
export async function loadAppearanceAdmin(query, now = Date.now()) {
  const config = await getAppearanceConfig({ fresh: true })
  const { settings, events } = config
  const timezone = settings.timezone

  const simulatedRaw = typeof query.at === "string" ? query.at : ""
  const simulatedAt = simulatedRaw ? localToInstant(simulatedRaw, timezone) : null
  const current = decide(config, now)
  // Simulation only: drafts can be previewed as if active, without changing them.
  const includeDrafts = query.drafts === "1"
  const simulationConfig = includeDrafts ? { ...config, events: events.map((event) => ({ ...event, status: "active" })) } : config
  const simulated = simulatedAt ? decide(simulationConfig, simulatedAt) : null

  const year = Number.isInteger(Number(query.year)) && Number(query.year) > 2000 && Number(query.year) < 2200 ? Number(query.year) : zonedParts(now, timezone).year
  const yearStart = Date.UTC(year, 0, 1)
  const yearEnd = Date.UTC(year + 1, 0, 1)
  const calendar = events.map((event) => ({
    id: event.id,
    spans: occurrences(event.rule, event.timezone || timezone, year - 1, year)
      .filter((span) => span.end > yearStart && span.start < yearEnd)
      .map((span) => ({ start: span.start, end: span.end, from: localDateKey(span.start, event.timezone || timezone), to: localDateKey(span.end, event.timezone || timezone) })),
  }))

  const media = await prisma.media.findMany({
    where: { type: { startsWith: "image/" } },
    orderBy: { createdAt: "desc" },
    take: 60,
    select: { url: true, alt: true },
  }).catch(() => [])

  const serialize = (decision) =>
    decision && {
      theme: decision.theme,
      source: decision.source,
      reason: decision.reason,
      eventId: decision.event?.id ?? null,
      nextTransition: decision.nextTransition,
      nextTransitionLocal: decision.nextTransition ? localInput(decision.nextTransition, timezone).replace("T", " à ") : null,
      candidates: decision.candidates ?? [],
      collisions: decision.collisions ?? [],
    };

  return {
    settings: { timezone, mode: settings.mode, overrideTheme: settings.overrideTheme ?? null, overrideEventId: settings.overrideEventId ?? null, overrideUntilLocal: settings.overrideUntil ? localInput(new Date(settings.overrideUntil).getTime(), timezone) : "" },
    events: JSON.parse(JSON.stringify(events.map((event) => ({ ...event, ruleText: describeRule(event.rule) })))),
    current: serialize(current),
    simulated: serialize(simulated),
    simulatedLocal: simulatedAt ? localInput(simulatedAt, timezone) : "",
    includeDrafts,
    nowLocal: localInput(now, timezone),
    previews: { fr: presentDecision(simulated ?? current, "fr"), en: presentDecision(simulated ?? current, "en") },
    year,
    calendar,
    overlaps: findOverlaps(events, timezone, year).map((overlap) => ({ ...overlap, from: localDateKey(overlap.start, timezone), to: localDateKey(overlap.end, timezone) })),
    media: media.filter((item) => /^(\/uploads\/|https:\/\/)/.test(item.url)),
  };
}
