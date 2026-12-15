/**
 * Public presentation of a resolved decision (pure, shared by the server
 * layout, the pages and the admin simulation): theme view, seasonal edition,
 * year of reference, and the visitor's "rendu classique".
 */
import { celebratedYear } from "./calendar.js";
import { presentTheme } from "./themes.js";
import { isValidTimeZone } from "./zoned-time.js";

export const safeIllustration = (media) => {
  const url = media && typeof media === "object" ? media.illustration : null;
  return typeof url === "string" && /^(\/uploads\/|https:\/\/)[^\s"'<>]{1,400}$/.test(url) ? url : null;
};

/** Serializable presentation for the public layout (same decision on server and client). */
export function presentDecision(decision, locale) {
  const view = presentTheme(decision.theme, decision.event, locale);
  const zone = isValidTimeZone(decision.event?.timezone) ? decision.event.timezone : decision.timezone;
  return {
    ...view,
    // Year of reference of the edition, from the resolved occurrence (31 Dec and 1 Jan agree).
    editionYear: view.edition && isValidTimeZone(zone) ? celebratedYear(decision.activeFrom ?? decision.now, zone) : null,
    illustration: decision.theme === "normal" ? null : safeIllustration(decision.event?.media),
    eventSlug: decision.event?.slug ?? null,
    nextTransition: decision.nextTransition,
    serverNow: decision.now,
    suspended: null,
  };
}

/**
 * The visitor asked for the classic rendering: the normal theme, keeping the
 * calendar transition (the page still refreshes at the next boundary) and the
 * name of the edition set aside, so it can be brought back.
 */
export function withClassicPreference(view, locale) {
  if (view.theme === "normal") return view;
  return {
    ...presentTheme("normal", null, locale),
    editionYear: null,
    illustration: null,
    eventSlug: null,
    nextTransition: view.nextTransition,
    serverNow: view.serverNow,
    suspended: { theme: view.theme, label: view.label },
  };
}

