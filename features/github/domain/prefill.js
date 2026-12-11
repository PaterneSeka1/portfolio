/**
 * Prepares an editable project draft from a repository, its README excerpt
 * and the contribution evidence. Pure functions. Only documented facts are
 * used: role, results, responsibilities and metrics are never generated.
 */
import { detectLanguage } from "./readme.js";
import { isOwnedBy } from "./qualify.js";

const ACRONYMS = new Set(["api", "ai", "ia", "rh", "crm", "erp", "cms", "ui", "ux", "qr", "pwa", "sdk", "cli", "seo", "saas", "vps", "rag", "llm", "bi", "id", "app"]);

export function slugify(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** "vedem-ticket_api" -> "Vedem Ticket API" */
export function humanizeRepoName(name) {
  const words = String(name ?? "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[-_.\s]+/)
    .filter(Boolean);
  return words
    .map((word) => (ACRONYMS.has(word.toLowerCase()) && word.toLowerCase() !== "app" ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(" ")
    .slice(0, 120);
}

export function uniqueSlug(base, taken) {
  const root = slugify(base) || "projet";
  if (!taken.has(root)) return root;
  for (let i = 2; i < 1000; i += 1) {
    const candidate = `${root.slice(0, 76)}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${root.slice(0, 70)}-${Date.now().toString(36)}`;
}

const truncate = (text, max) => {
  const value = String(text ?? "").replace(/\s+/g, " ").trim();
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
};

const AI_TOPICS = /^(ai|ia|llm|rag|chatbot|machine-learning|ml|nlp|openai|gpt|langchain|deep-learning|computer-vision)$/i;
const SITE_TOPICS = /^(website|site|landing-page|landing|portfolio|blog|vitrine|showcase)$/i;
const SAAS_TOPICS = /^(saas|multi-tenant|subscription|b2b-saas)$/i;

export function guessCategory({ topics = [], stackLayers = {}, homepage = null, stack = [] }) {
  if (topics.some((t) => AI_TOPICS.test(t)) || (stackLayers.ai ?? []).length) return "ai";
  if (topics.some((t) => SAAS_TOPICS.test(t))) return "saas";
  if (topics.some((t) => SITE_TOPICS.test(t))) return "website";
  const hasServer = (stackLayers.backend ?? []).length || (stackLayers.database ?? []).length || (stackLayers.orm ?? []).length;
  if (!hasServer && homepage && stack.some((s) => ["Next.js", "Astro", "Nuxt", "React", "Vue.js", "SvelteKit"].includes(s))) return "website";
  return "business";
}

const CONTEXT_HINTS = [
  [/\bscouts?\b|ascci|scoutisme/i, "scout"],
  [/epitech|universit|school|école|ecole|academic|académique|projet de fin|pfe|master|licence\b|bootcamp/i, "academic"],
  [/association|associatif|ong\b|ngo|nonprofit|non-profit|bénévol/i, "associative"],
];

/**
 * Contexts are suggestions. A personal repository is "personal"; an
 * organisation repository with proven contributions is "collaborative";
 * an external public contribution is "open_source". Professional context is
 * never assumed: only the admin can state it.
 */
export function guessContexts({ repo, owned, qualification, text = "" }) {
  const contexts = new Set();
  if (owned && repo.ownerType !== "Organization") contexts.add("personal");
  if (!owned && repo.ownerType === "Organization" && ["integrated", "code", "collaborative", "proposed"].includes(qualification)) contexts.add("collaborative");
  if (!owned && !repo.isPrivate && ["integrated", "proposed"].includes(qualification)) contexts.add("open_source");
  const haystack = `${repo.name} ${repo.fullName} ${repo.description ?? ""} ${(repo.topics ?? []).join(" ")} ${text}`;
  for (const [pattern, context] of CONTEXT_HINTS) if (pattern.test(haystack)) contexts.add(context);
  return [...contexts];
}

export function guessParticipation({ owned, contributorsCount, qualification }) {
  if (!owned) return ["integrated", "proposed"].includes(qualification) ? "contribution" : "team";
  if (contributorsCount && contributorsCount > 1) return "team";
  if (contributorsCount === 1) return "solo";
  return null; // unknown: left to the admin
}

/** 2 to 4 short highlights taken from the documented features (no invention). */
export function pickHighlights(features = []) {
  const short = features.map((feature) => truncate(feature.replace(/[.;:]$/, ""), 60)).filter((feature) => feature.length >= 4 && feature.length <= 60);
  return short.length >= 2 ? short.slice(0, 4) : [];
}

/**
 * @param {object} input
 * @param {object} input.repo           GitHubRepository row (or normalised + enrichment)
 * @param {{ githubId: string, login: string }[]} input.accounts
 * @param {object} input.qualification  result of qualifyRepository
 * @param {Record<string, {firstAt?: any, lastAt?: any}>} [input.contributions]
 * @param {Set<string>} input.takenSlugs
 * @param {object[]} [input.extraRepos] other repositories grouped in the same project
 * @param {number|null} [input.contributorsCount]
 */
export function buildProjectDraft({ repo, accounts, qualification, contributions = {}, takenSlugs, extraRepos = [], contributorsCount = null, stackLayers = {} }) {
  const owned = accounts.some((account) => isOwnedBy(repo, account));
  const title = humanizeRepoName(repo.name);
  const slug = uniqueSlug(repo.name, takenSlugs);

  const all = [repo, ...extraRepos];
  const stack = [...new Set(all.flatMap((r) => (r.detectedStack?.length ? r.detectedStack : r.primaryLanguage ? [r.primaryLanguage] : [])))].slice(0, 8);
  const features = [...new Set(all.flatMap((r) => r.readmeFeatures ?? []))].slice(0, 6);

  // Source text: description first (written for humans), then README excerpt.
  const description = repo.description && repo.description.length >= 20 ? repo.description : null;
  const source = description ?? repo.readmeExcerpt ?? null;
  const sourceLanguage = detectLanguage(source) ?? repo.readmeLanguage ?? null;
  const summary = source ? truncate(source, 400) : "";
  const solution = repo.readmeExcerpt && repo.readmeExcerpt !== summary ? truncate(repo.readmeExcerpt, 600) : "";

  const firstDates = Object.values(contributions).map((w) => w?.firstAt).filter(Boolean).map((d) => new Date(d));
  const lastDates = Object.values(contributions).map((w) => w?.lastAt).filter(Boolean).map((d) => new Date(d));
  const periodStart = firstDates.length ? new Date(Math.min(...firstDates)) : owned ? repo.ghCreatedAt ?? null : null;
  const periodEnd = lastDates.length ? new Date(Math.max(...lastDates)) : owned ? repo.ghPushedAt ?? null : null;

  const category = guessCategory({ topics: repo.topics ?? [], stackLayers, homepage: repo.homepage, stack });
  const caseStudy = {};
  if (solution) caseStudy.solution = solution;
  if (features.length) caseStudy.features = features;
  const highlights = pickHighlights(features);
  if (highlights.length) caseStudy.highlights = highlights;

  const draft = {
    title,
    slug,
    summary,
    category,
    // Visibility of the project page (not of the repository): a private repository stays private.
    visibility: repo.isPrivate ? "private" : "public",
    technologies: stack,
    // Public links only for public repositories; a private repository is never linked.
    githubUrl: !repo.isPrivate ? repo.htmlUrl : null,
    publicUrl: !repo.isPrivate && repo.homepage ? repo.homepage : null,
    contexts: guessContexts({ repo, owned, qualification: qualification.qualification, text: repo.readmeExcerpt ?? "" }),
    participation: guessParticipation({ owned, contributorsCount, qualification: qualification.qualification }),
    periodStart,
    periodEnd,
    organization: repo.ownerType === "Organization" ? repo.ownerLogin : null,
    caseStudy,
    seoDescription: summary ? truncate(summary, 160) : null,
    en: null,
  };

  // README written in English: keep the original text in the English version
  // and let the admin write (or auto-translate) the French one.
  if (sourceLanguage === "en" && summary) {
    draft.en = { title, summary, ...(solution ? { caseStudy: { solution, ...(features.length ? { features } : {}) } } : {}) };
  }

  return { draft, sourceLanguage, needsTranslation: sourceLanguage === "en" };
}

/* ---------- Matching with existing projects ---------- */

const normalizeUrl = (url) =>
  String(url ?? "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\.git$/, "")
    .replace(/\/+$/, "");

const tokens = (text) =>
  new Set(
    slugify(text)
      .split("-")
      .filter((token) => token.length > 1 && !["app", "web", "api", "the", "de", "la", "le", "les", "front", "frontend", "back", "backend", "platform", "plateforme"].includes(token))
  );

/**
 * Certain match: same repository URL (current or previous name).
 * Suggested match: same slug or same significant words, to be confirmed.
 * @returns {{ certain: string|null, suggested: string|null }}
 */
export function matchExistingProject(repo, projects) {
  const urls = new Set([repo.htmlUrl, ...(repo.previousNames ?? []).map((name) => `https://github.com/${name}`)].map(normalizeUrl));
  const certain = projects.find((project) => project.githubUrl && urls.has(normalizeUrl(project.githubUrl)));
  if (certain) return { certain: certain.id, suggested: null };

  const repoSlug = slugify(repo.name);
  const repoTokens = tokens(repo.name);
  const homepage = repo.homepage ? normalizeUrl(repo.homepage) : null;
  const suggested = projects.find((project) => {
    if (project.slug === repoSlug) return true;
    if (homepage && project.publicUrl && normalizeUrl(project.publicUrl) === homepage) return true;
    const projectTokens = tokens(`${project.slug} ${project.title}`);
    if (!repoTokens.size) return false;
    return [...repoTokens].every((token) => projectTokens.has(token));
  });
  return { certain: null, suggested: suggested?.id ?? null };
}

/* ---------- Grouping suggestions (several repositories, one project) ---------- */

const PART_SUFFIX = /[-_.](front|frontend|front-end|back|backend|back-end|api|server|serveur|web|webapp|client|mobile|app|android|ios|admin|dashboard|infra|infrastructure|ops|deploy|shared|common|lib|core|ui|docs)$/i;

/** Base name used to suggest grouping: "vedem-ticket-backend" -> "vedem-ticket". */
export function groupKey(name) {
  let value = String(name ?? "").toLowerCase();
  for (let i = 0; i < 2; i += 1) value = value.replace(PART_SUFFIX, "");
  return value;
}

export function guessRepoRole(name) {
  const value = String(name ?? "").toLowerCase();
  if (/(front|web|client|ui)$/.test(value) || /[-_](front|frontend|web|client)([-_]|$)/.test(value)) return "frontend";
  if (/[-_](back|backend|api|server|serveur)([-_]|$)/.test(value)) return "backend";
  if (/[-_](mobile|android|ios|app)([-_]|$)/.test(value)) return "mobile";
  if (/[-_](infra|infrastructure|ops|deploy)([-_]|$)/.test(value)) return "infra";
  if (/[-_](shared|common|lib|core|sdk)([-_]|$)/.test(value)) return "library";
  return "other";
}

/** Groups of ≥ 2 repositories sharing the same base name (same owner). Suggestions only. */
export function suggestGroups(repos) {
  const groups = new Map();
  for (const repo of repos) {
    const key = `${String(repo.ownerLogin).toLowerCase()}/${groupKey(repo.name)}`;
    if (groupKey(repo.name) === String(repo.name).toLowerCase() && !repos.some((other) => other !== repo && groupKey(other.name) === String(repo.name).toLowerCase())) continue;
    (groups.get(key) ?? groups.set(key, []).get(key)).push(repo);
  }
  return [...groups.entries()].filter(([, members]) => members.length >= 2).map(([key, members]) => ({ key, repositoryIds: members.map((m) => m.id) }));
}
