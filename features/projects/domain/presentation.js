/** Presentation helpers for projects, shared by the public pages (pure functions). */

/** Slots of the hero composition (admin labels), in the order HeroShowcase reads them. */
export const HERO_SLOTS = [
  { rank: 1, label: "Projet principal", hint: "Grand cadre, en arrière-plan" },
  { rank: 2, label: "Deuxième projet", hint: "Cadre de premier plan" },
  { rank: 3, label: "Troisième projet", hint: "Cadre mobile" },
];

/** @param {import("@/shared/types").Project} project */
export const isPrivateProject = (project) => project.visibility === "private";

/**
 * Short proof points for a project: the dedicated "Points clés" field when it
 * is filled in the admin, otherwise the first main features.
 * @param {import("@/shared/types").Project} project
 * @param {number} [max]
 * @returns {string[]}
 */
export function projectHighlights(project, max = 4) {
  const cs = project.caseStudy ?? {};
  if (cs.highlights?.length) return cs.highlights.slice(0, max);
  return (cs.features ?? []).slice(0, Math.min(max, 3));
}

/**
 * Up to three projects for the hero, chosen in the admin (Project.heroRank,
 * 1 = main frame). Fallback when a slot is empty, or its project archived,
 * unpublished or deleted (it is then absent from `projects`): the other
 * featured projects, in the admin order. Projects without screenshot keep
 * working (HeroShowcase draws an abstract sketch).
 * @param {import("@/shared/types").Project[]} projects  published projects
 * @returns {import("@/shared/types").Project[]}
 */
export function pickShowcaseProjects(projects) {
  const ranked = projects
    .filter((project) => Number.isInteger(project.heroRank) && project.heroRank >= 1 && project.heroRank <= 3)
    .sort((a, b) => a.heroRank - b.heroRank || (a.order ?? 0) - (b.order ?? 0));
  const picked = ranked.slice(0, 3);
  for (const project of projects.filter((p) => p.featured)) {
    if (picked.length >= 3) break;
    if (!picked.includes(project)) picked.push(project);
  }
  return picked;
}

/**
 * Editorial rhythm of a project grid (12 columns from lg): large + offset
 * narrow, then a wide horizontal card, repeated. Works for any number of
 * projects; a lone last card is always wide.
 * @param {number} index
 * @param {number} count
 */
export function projectGridSlot(index, count) {
  const position = index % 3
  const isLast = index === count - 1
  if (position === 2 || (isLast && position === 0)) return { className: "lg:col-span-12", layout: "wide" }
  if (position === 0) return { className: "lg:col-span-7", layout: "tall" }
  return { className: "lg:col-span-5 lg:mt-28", layout: "tall" }
}

const PARTICIPATION_FACTS = {
  fr: {
    participation: "Participation",
    period: "Période",
    organization: "Organisation",
    values: { solo: "Projet réalisé seul", team: "Projet réalisé en équipe", contribution: "Contribution à un projet existant" },
    ongoing: "en cours",
  },
  en: {
    participation: "Involvement",
    period: "Period",
    organization: "Organisation",
    values: { solo: "Built on my own", team: "Built within a team", contribution: "Contribution to an existing project" },
    ongoing: "ongoing",
  },
};

const formatMonth = (value, locale) =>
  new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-FR", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(value));

/**
 * Honest participation facts for the case study aside: how the owner took
 * part, when, and for whom (organisation only when allowed — the public
 * projection already removes it otherwise). Contribution statistics are never shown.
 * @returns {{ key: string, label: string, value: string }[]}
 */
export function participationFacts(project, locale = "fr") {
  const t = PARTICIPATION_FACTS[locale] ?? PARTICIPATION_FACTS.fr;
  const facts = [];
  if (project.participation && t.values[project.participation]) {
    facts.push({ key: "participation", label: t.participation, value: t.values[project.participation] });
  }
  if (project.periodStart) {
    const start = formatMonth(project.periodStart, locale);
    const end = project.periodEnd ? formatMonth(project.periodEnd, locale) : t.ongoing;
    facts.push({ key: "period", label: t.period, value: start === end ? start : `${start} – ${end}` });
  }
  if (project.organization) facts.push({ key: "organization", label: t.organization, value: project.organization });
  return facts;
}
