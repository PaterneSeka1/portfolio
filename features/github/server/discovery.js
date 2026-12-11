/**
 * Read-only GitHub calls used by the sync. Every function takes a client from
 * createGitHubClient(): nothing here writes to GitHub.
 *
 * Sources and their real limits (documented in docs/github/GITHUB_SYNC.md):
 * - GET /user/repos: repositories the connection can see (owner, collaborator,
 *   organisation member). Access is not a contribution.
 * - GraphQL contributionsCollection: one window of at most one year per query,
 *   at most 100 repositories per contribution type, private contributions only
 *   when the token can read the repository (otherwise counted in
 *   restrictedContributionsCount, without details). Commits are attributed by
 *   e-mail: commits made with an unverified address are missing.
 */
import { normalizeGraphRepo, normalizeRestRepo } from "../domain/normalize.js";
import { parseLinkHeader } from "./client.js";
import { MANIFEST_FILES, isAllowedManifest } from "../domain/stack.js";

const REPO_FIELDS = `
  id databaseId name nameWithOwner url description homepageUrl isPrivate isFork isArchived
  createdAt updatedAt pushedAt
  owner { login __typename }
  parent { nameWithOwner databaseId }
  primaryLanguage { name }
  defaultBranchRef { name }
  licenseInfo { spdxId }
  repositoryTopics(first: 20) { nodes { topic { name } } }
`;

export async function fetchViewer(client) {
  const { data } = await client.graphql(`query {
    viewer {
      databaseId login name avatarUrl
      contributionsCollection { contributionYears }
      organizations(first: 100) { nodes { login databaseId } }
    }
  }`);
  const viewer = data?.viewer;
  if (!viewer?.databaseId) throw new Error("Identité GitHub introuvable.");
  return {
    githubId: String(viewer.databaseId),
    login: viewer.login,
    name: viewer.name ?? null,
    avatarUrl: viewer.avatarUrl ?? null,
    years: [...(viewer.contributionsCollection?.contributionYears ?? [])].sort((a, b) => b - a),
    organizations: (viewer.organizations?.nodes ?? []).filter(Boolean).map((org) => ({ login: org.login, id: String(org.databaseId) })),
  };
}

/** One page of /user/repos. Returns the normalised repositories and the next page URL. */
export async function fetchRepositoryPage(client, url = "/user/repos?affiliation=owner,collaborator,organization_member&visibility=all&sort=pushed&per_page=100") {
  const result = await client.request(url);
  const repos = (Array.isArray(result.data) ? result.data : []).map(normalizeRestRepo).filter(Boolean);
  return { repos, nextUrl: parseLinkHeader(result.headers.get("link")).next ?? null };
}

const CONTRIBUTIONS_QUERY = `query($from: DateTime!, $to: DateTime!) {
  viewer {
    contributionsCollection(from: $from, to: $to) {
      restrictedContributionsCount
      commitContributionsByRepository(maxRepositories: 100) {
        repository { ${REPO_FIELDS} }
        contributions(first: 100) { totalCount nodes { occurredAt commitCount } }
      }
      pullRequestContributionsByRepository(maxRepositories: 100) {
        repository { ${REPO_FIELDS} }
        contributions(first: 100) { totalCount nodes { occurredAt pullRequest { number url state merged } } }
      }
      pullRequestReviewContributionsByRepository(maxRepositories: 100) {
        repository { ${REPO_FIELDS} }
        contributions(first: 100) { totalCount nodes { occurredAt } }
      }
      issueContributionsByRepository(maxRepositories: 100) {
        repository { ${REPO_FIELDS} }
        contributions(first: 100) { totalCount nodes { occurredAt } }
      }
    }
  }
}`;

const span = (nodes) => {
  const dates = nodes.map((node) => node?.occurredAt).filter(Boolean).map((value) => new Date(value).getTime());
  return dates.length ? { firstAt: new Date(Math.min(...dates)), lastAt: new Date(Math.max(...dates)) } : { firstAt: null, lastAt: null };
};

/**
 * Contributions of one calendar year (the API accepts at most one year).
 * @returns {{ repos: object[], entries: { githubId: string, kind: string, count: number, firstAt: Date|null, lastAt: Date|null, evidence?: object }[], restricted: number, truncated: boolean }}
 */
export async function fetchContributionsForYear(client, year, now = new Date()) {
  const from = new Date(Date.UTC(year, 0, 1));
  const end = new Date(Date.UTC(year + 1, 0, 1) - 1000);
  const to = end > now ? now : end;
  const { data } = await client.graphql(CONTRIBUTIONS_QUERY, { from: from.toISOString(), to: to.toISOString() });
  const collection = data?.viewer?.contributionsCollection;
  const repos = new Map();
  const entries = [];
  let truncated = false;
  if (!collection) return { repos: [], entries, restricted: 0, truncated };

  const keep = (repository) => {
    const repo = normalizeGraphRepo(repository);
    if (repo) repos.set(repo.githubId, repo);
    return repo;
  };

  for (const item of collection.commitContributionsByRepository ?? []) {
    const repo = keep(item?.repository);
    if (!repo) continue;
    const nodes = item.contributions?.nodes ?? [];
    if ((item.contributions?.totalCount ?? 0) > nodes.length) truncated = true;
    const commits = nodes.reduce((sum, node) => sum + (node?.commitCount ?? 0), 0);
    entries.push({ githubId: repo.githubId, kind: "commit", count: commits || item.contributions?.totalCount || 0, ...span(nodes) });
  }

  for (const item of collection.pullRequestContributionsByRepository ?? []) {
    const repo = keep(item?.repository);
    if (!repo) continue;
    const nodes = item.contributions?.nodes ?? [];
    if ((item.contributions?.totalCount ?? 0) > nodes.length) truncated = true;
    const groups = { pull_request_merged: [], pull_request_open: [], pull_request_closed: [] };
    for (const node of nodes) {
      const pr = node?.pullRequest;
      if (!pr) continue;
      const kind = pr.merged ? "pull_request_merged" : pr.state === "OPEN" ? "pull_request_open" : "pull_request_closed";
      groups[kind].push(node);
    }
    for (const [kind, list] of Object.entries(groups)) {
      if (!list.length) continue;
      entries.push({
        githubId: repo.githubId,
        kind,
        count: list.length,
        ...span(list),
        // Pointers kept for the admin only (public pages never show them).
        evidence: { pullRequests: list.slice(0, 5).map((node) => ({ number: node.pullRequest.number, url: node.pullRequest.url })) },
      });
    }
  }

  for (const [field, kind] of [
    ["pullRequestReviewContributionsByRepository", "review"],
    ["issueContributionsByRepository", "issue"],
  ]) {
    for (const item of collection[field] ?? []) {
      const repo = keep(item?.repository);
      if (!repo) continue;
      const nodes = item.contributions?.nodes ?? [];
      entries.push({ githubId: repo.githubId, kind, count: item.contributions?.totalCount ?? nodes.length, ...span(nodes) });
    }
  }

  return { repos: [...repos.values()], entries, restricted: collection.restrictedContributionsCount ?? 0, truncated };
}

/**
 * Details used to prepare a project: README, manifests (allow-list only),
 * languages, contributors count and, for forks, the distance to the parent.
 * @param {{ fullName: string, isFork: boolean, defaultBranch?: string|null, etags?: object|null }} repo
 */
export async function fetchRepositoryDetails(client, repo) {
  const base = `/repos/${repo.fullName.split("/").map(encodeURIComponent).join("/")}`;
  const etags = { ...(repo.etags ?? {}) };
  const details = { readme: undefined, files: {}, languages: null, contributorsCount: null, parent: null, aheadBy: null, gone: false };

  const meta = await client.request(base, { allow404: true });
  if (meta.status === 404) return { ...details, gone: true };
  const fresh = normalizeRestRepo(meta.data);
  details.fresh = fresh;

  const readme = await client.request(`${base}/readme`, { accept: "application/vnd.github.raw+json", etag: etags.readme, allow404: true });
  if (readme.notModified) details.readme = undefined; // unchanged: keep the stored excerpt
  else if (readme.status === 404) details.readme = null;
  else {
    details.readme = typeof readme.data === "string" ? readme.data : "";
    if (readme.etag) etags.readme = readme.etag;
  }

  const root = await client.request(`${base}/contents/`, { allow404: true });
  const names = new Set((Array.isArray(root.data) ? root.data : []).map((entry) => (entry.type === "dir" ? `${entry.name}/` : entry.name)));
  const wanted = MANIFEST_FILES.filter((path) => (path.includes("/") ? names.has(`${path.split("/")[0]}/`) : names.has(path)));
  for (const path of wanted.slice(0, 8)) {
    if (!isAllowedManifest(path)) continue;
    const file = await client.request(`${base}/contents/${path}`, { accept: "application/vnd.github.raw+json", allow404: true });
    if (typeof file.data === "string") details.files[path] = file.data.slice(0, 100_000);
  }

  const languages = await client.request(`${base}/languages`, { allow404: true });
  details.languages = languages.data && typeof languages.data === "object" ? languages.data : null;

  const contributors = await client.request(`${base}/contributors?per_page=1&anon=0`, { allow404: true });
  if (contributors.status === 204 || !Array.isArray(contributors.data)) details.contributorsCount = 0;
  else {
    const last = parseLinkHeader(contributors.headers.get("link")).last;
    details.contributorsCount = last ? Number(new URL(last).searchParams.get("page")) || contributors.data.length : contributors.data.length;
  }

  if (fresh?.isFork && fresh.parentFullName) {
    details.parent = { fullName: fresh.parentFullName, githubId: fresh.parentGithubId };
    const parentBranch = meta.data?.parent?.default_branch;
    if (parentBranch && fresh.defaultBranch) {
      const compare = await client.request(
        `/repos/${fresh.parentFullName}/compare/${encodeURIComponent(parentBranch)}...${encodeURIComponent(`${fresh.ownerLogin}:${fresh.defaultBranch}`)}`,
        { allow404: true }
      );
      details.aheadBy = typeof compare.data?.ahead_by === "number" ? compare.data.ahead_by : null;
    }
  }

  details.etags = etags;
  return details;
}

/** Looks a repository up by its stable id (survives renames/transfers). */
export async function fetchRepositoryById(client, githubId) {
  const result = await client.request(`/repositories/${encodeURIComponent(githubId)}`, { allow404: true });
  if (result.status === 404) return null;
  return normalizeRestRepo(result.data);
}

/** Permissions of the current token (fine-grained tokens and GitHub App user tokens). */
export async function fetchTokenScopes(client) {
  const result = await client.request("/user");
  return { scopes: result.headers.get("x-oauth-scopes"), acceptedPermissions: result.headers.get("x-accepted-github-permissions") };
}
