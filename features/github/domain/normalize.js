/**
 * Normalisation of GitHub payloads (REST or GraphQL) into the shape stored in
 * GitHubRepository. Pure functions: no I/O.
 */

const toDate = (value) => (value ? new Date(value) : null);
const cleanText = (value, max = 500) => {
  if (typeof value !== "string") return null;
  const text = value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.slice(0, max) : null;
};

/** Accepts only http(s) URLs (homepage fields can contain anything). */
export function safeHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  let candidate = value.trim();
  if (!/^https?:\/\//i.test(candidate)) candidate = `https://${candidate}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

/** REST repository object (GET /user/repos, /repos/{owner}/{repo}). */
export function normalizeRestRepo(repo) {
  if (!repo || repo.id === undefined) return null;
  return {
    githubId: String(repo.id),
    nodeId: repo.node_id ?? null,
    name: repo.name,
    fullName: repo.full_name,
    ownerLogin: repo.owner?.login ?? repo.full_name?.split("/")[0],
    ownerType: repo.owner?.type ?? "User",
    ownerGithubId: repo.owner?.id !== undefined ? String(repo.owner.id) : null,
    description: cleanText(repo.description),
    homepage: safeHttpUrl(repo.homepage),
    htmlUrl: repo.html_url,
    isPrivate: Boolean(repo.private),
    isFork: Boolean(repo.fork),
    parentFullName: repo.parent?.full_name ?? null,
    parentGithubId: repo.parent?.id !== undefined ? String(repo.parent.id) : null,
    isArchived: Boolean(repo.archived),
    defaultBranch: repo.default_branch ?? null,
    primaryLanguage: repo.language ?? null,
    topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 20) : [],
    license: repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION" ? repo.license.spdx_id : null,
    ghCreatedAt: toDate(repo.created_at),
    ghUpdatedAt: toDate(repo.updated_at),
    ghPushedAt: toDate(repo.pushed_at),
    permissions: repo.permissions ?? null,
  };
}

/** GraphQL Repository node (fields selected in discovery.js REPO_FIELDS). */
export function normalizeGraphRepo(node) {
  if (!node || node.databaseId === undefined || node.databaseId === null) return null;
  return {
    githubId: String(node.databaseId),
    nodeId: node.id ?? null,
    name: node.name,
    fullName: node.nameWithOwner,
    ownerLogin: node.owner?.login ?? node.nameWithOwner?.split("/")[0],
    ownerType: node.owner?.__typename === "Organization" ? "Organization" : "User",
    ownerGithubId: null,
    description: cleanText(node.description),
    homepage: safeHttpUrl(node.homepageUrl),
    htmlUrl: node.url,
    isPrivate: Boolean(node.isPrivate),
    isFork: Boolean(node.isFork),
    parentFullName: node.parent?.nameWithOwner ?? null,
    parentGithubId: node.parent?.databaseId ? String(node.parent.databaseId) : null,
    isArchived: Boolean(node.isArchived),
    defaultBranch: node.defaultBranchRef?.name ?? null,
    primaryLanguage: node.primaryLanguage?.name ?? null,
    topics: (node.repositoryTopics?.nodes ?? []).map((topic) => topic?.topic?.name).filter(Boolean).slice(0, 20),
    license: node.licenseInfo?.spdxId && node.licenseInfo.spdxId !== "NOASSERTION" ? node.licenseInfo.spdxId : null,
    ghCreatedAt: toDate(node.createdAt),
    ghUpdatedAt: toDate(node.updatedAt),
    ghPushedAt: toDate(node.pushedAt),
    permissions: null,
  };
}

/** Fields of a repository that matter for the public presentation (change detection). */
export const PRESENTATION_FIELDS = ["fullName", "description", "homepage", "isPrivate", "isArchived", "topics", "ownerLogin", "detectedStack"];

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Presentation-relevant differences between the stored repository and a fresh
 * normalisation. Commits, stars or push dates never produce a change.
 */
/**
 * PostgreSQL refuse le caractère nul (U+0000) dans `text` comme dans `jsonb`
 * (erreur 22021). Certains README ou descriptions GitHub en contiennent :
 * il est retiré, en profondeur, avant toute écriture en base.
 */
export function stripNullChars(value) {
  if (typeof value === "string") return value.includes("\u0000") ? value.replaceAll("\u0000", "") : value;
  if (Array.isArray(value)) return value.map(stripNullChars);
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, stripNullChars(item)]));
  }
  return value;
}

export function diffRepository(stored, fresh, now = new Date()) {
  if (!stored || !fresh) return [];
  const changes = [];
  for (const field of PRESENTATION_FIELDS) {
    if (!(field in fresh)) continue;
    const before = field === "topics" || field === "detectedStack" ? [...(stored[field] ?? [])].sort() : stored[field];
    const after = field === "topics" || field === "detectedStack" ? [...(fresh[field] ?? [])].sort() : fresh[field];
    if (!same(before, after)) changes.push({ field, before: stored[field] ?? null, after: fresh[field] ?? null, at: now.toISOString() });
  }
  return changes;
}

/** Merges new changes into the stored list: latest value wins per field, no-op changes dropped. */
export function mergeChanges(existing, incoming) {
  const byField = new Map((Array.isArray(existing) ? existing : []).map((change) => [change.field, change]));
  for (const change of incoming) {
    const previous = byField.get(change.field);
    const merged = previous ? { ...change, before: previous.before } : change;
    if (same(merged.before, merged.after)) byField.delete(change.field);
    else byField.set(change.field, merged);
  }
  return [...byField.values()];
}
