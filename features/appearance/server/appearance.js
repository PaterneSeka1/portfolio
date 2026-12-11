/**
 * Appearance service (lot 4): configuration, public decision, admin mutations.
 *
 * Cache strategy: the configuration (settings + events, a few rows) is kept in
 * memory for at most CONFIG_TTL_MS and dropped by every admin write on this
 * instance. The decision itself is recomputed on each request from the
 * injected clock, so a calendar boundary is applied exactly, without cron.
 * The page receives `nextTransition` to refresh itself when it is reached.
 */
import { z } from "zod";
import { prisma } from "../../../lib/prisma";
import { isValidTimeZone, parseLocal, zonedToInstant } from "../domain/zoned-time.js";
import { normalizeRule } from "../domain/calendar.js";
import { MODES, resolveAppearance } from "../domain/resolve.js";
import { BADGES, ENGINES, INTENSITIES, PALETTES, SCOPES, THEME_KEYS, presentTheme } from "../domain/themes.js";

export const DEFAULT_TIMEZONE = "Africa/Abidjan";
const CONFIG_TTL_MS = 30_000;

let memo = null;

/** Drops the cached configuration (called after each admin write). */
export function resetAppearanceCache() {
  memo = null;
}

async function readConfig(db = prisma) {
  const [settings, events] = await Promise.all([
    db.appearanceSettings.findUnique({ where: { id: "site" } }),
    db.appearanceEvent.findMany({ orderBy: [{ priority: "desc" }, { slug: "asc" }] }),
  ]);
  return {
    settings: settings ?? { id: "site", timezone: DEFAULT_TIMEZONE, mode: "auto", overrideTheme: null, overrideEventId: null, overrideUntil: null },
    events,
  };
}

/** Configuration, cached briefly. Never throws: a database error falls back to the normal theme. */
export async function getAppearanceConfig({ fresh = false } = {}) {
  const now = Date.now();
  if (!fresh && memo && memo.expiresAt > now) return memo.config;
  try {
    const config = await readConfig();
    memo = { config, expiresAt: now + CONFIG_TTL_MS };
    return config;
  } catch (error) {
    console.error("[appearance] configuration illisible", error?.message);
    return { settings: { timezone: DEFAULT_TIMEZONE, mode: "off" }, events: [] };
  }
}

/** Resolver input from the stored configuration. */
export function decide(config, now) {
  const { settings, events } = config;
  return resolveAppearance({
    now,
    timezone: isValidTimeZone(settings.timezone) ? settings.timezone : DEFAULT_TIMEZONE,
    mode: Object.hasOwn(MODES, settings.mode) ? settings.mode : "auto",
    override: settings.overrideTheme ? { theme: settings.overrideTheme, eventId: settings.overrideEventId, until: settings.overrideUntil } : null,
    events,
  });
}

const safeIllustration = (media) => {
  const url = media && typeof media === "object" ? media.illustration : null;
  return typeof url === "string" && /^(\/uploads\/|https:\/\/)[^\s"'<>]{1,400}$/.test(url) ? url : null;
};

/** Serializable presentation for the public layout (same decision on server and client). */
export function presentDecision(decision, locale) {
  const view = presentTheme(decision.theme, decision.event, locale);
  return {
    ...view,
    illustration: decision.theme === "normal" ? null : safeIllustration(decision.event?.media),
    eventSlug: decision.event?.slug ?? null,
    nextTransition: decision.nextTransition,
    serverNow: decision.now,
  };
}

/** Public decision for a request. */
export async function getPublicAppearance(locale, now = Date.now()) {
  const config = await getAppearanceConfig();
  return presentDecision(decide(config, now), locale);
}

// ── Admin mutations (validated on the server) ────────────────────────────────

const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => value || null);

export const eventSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Identifiant : lettres minuscules, chiffres et tirets.")
    .max(60),
  title: z.string().trim().min(1, "Titre requis.").max(80),
  status: z.enum(["draft", "active"]),
  theme: z.enum(/** @type {[string, ...string[]]} */ (THEME_KEYS)),
  priority: z.coerce.number().int().min(-100).max(100),
  rule: z.unknown(),
  timezone: optionalText(60).refine((value) => value === null || isValidTimeZone(value), "Fuseau horaire inconnu."),
  messageFr: optionalText(140),
  messageEn: optionalText(140),
  palette: z.enum(/** @type {[string, ...string[]]} */ (Object.keys(PALETTES))).optional(),
  engine: z.enum(/** @type {[string, ...string[]]} */ (Object.keys(ENGINES))).optional(),
  badge: z.enum(/** @type {[string, ...string[]]} */ (Object.keys(BADGES))).optional(),
  intensity: z.enum(/** @type {[string, ...string[]]} */ (Object.keys(INTENSITIES))),
  scope: z.record(z.string(), z.boolean()).optional(),
  illustration: optionalText(400),
});

/**
 * Validates an event; returns Prisma data or field errors.
 * @param {unknown} input
 */
export async function parseEventInput(input, db = prisma) {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join(".") || "form", issue.message])) };
  }
  const value = parsed.data;
  const rule = normalizeRule(value.rule);
  if (!rule.ok) return { ok: false, errors: { rule: rule.error } };
  if (value.illustration) {
    const known = await db.media.findFirst({ where: { url: value.illustration }, select: { id: true } });
    if (!known || !safeIllustration({ illustration: value.illustration })) return { ok: false, errors: { illustration: "Choisissez une image de la médiathèque publique." } };
  }
  const scope = Object.fromEntries(Object.keys(SCOPES).map((zone) => [zone, value.scope?.[zone] !== false]));
  return {
    ok: true,
    data: {
      slug: value.slug,
      title: value.title,
      status: value.status,
      theme: value.theme,
      priority: value.priority,
      rule: rule.rule,
      timezone: value.timezone,
      messageFr: value.messageFr,
      messageEn: value.messageEn,
      options: { palette: value.palette ?? null, engine: value.engine ?? null, badge: value.badge ?? null },
      media: { illustration: value.illustration },
      intensity: value.intensity,
      scope,
    },
  };
}

export const settingsSchema = z.object({
  timezone: z.string().trim().refine(isValidTimeZone, "Fuseau horaire inconnu."),
  mode: z.enum(["auto", "manual", "off"]),
});

export const overrideSchema = z.object({
  theme: z.enum(/** @type {[string, ...string[]]} */ (THEME_KEYS)),
  eventId: z.string().trim().max(40).optional().nullable(),
  /** Local wall time "YYYY-MM-DDTHH:mm" in the site zone (never the browser zone). */
  until: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine((value) => !value || parseLocal(value) !== null, "Date d'expiration invalide."),
});

/** Instant of a local "YYYY-MM-DDTHH:mm" in a zone; null when empty or invalid. */
export function localToInstant(value, timeZone) {
  const local = parseLocal(value);
  return local ? zonedToInstant(local, isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE) : null;
}

/** Free slug for a copy ("noel-copie", "noel-copie-2"…). */
export async function copySlug(slug, db = prisma) {
  const taken = new Set((await db.appearanceEvent.findMany({ where: { slug: { startsWith: `${slug}-copie` } }, select: { slug: true } })).map((row) => row.slug));
  for (let index = 1; index < 100; index += 1) {
    const candidate = index === 1 ? `${slug}-copie` : `${slug}-copie-${index}`;
    if (!taken.has(candidate) && candidate.length <= 60) return candidate;
  }
  return `${slug.slice(0, 40)}-${Date.now().toString(36)}`;
}
