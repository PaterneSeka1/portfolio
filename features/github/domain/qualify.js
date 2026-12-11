/**
 * Explainable qualification of a repository for the discovery centre.
 * Pure function: evidence in, { qualification, score, state, reasons } out.
 * Access to a repository or membership of an organisation is never treated
 * as a proof of contribution.
 */

export const QUALIFICATIONS = {
  personal: { label: "Projet personnel potentiel", tone: "success" },
  independent_fork: { label: "Fork devenu projet indépendant", tone: "success" },
  integrated: { label: "Contribution intégrée", tone: "success" },
  code: { label: "Contribution au code", tone: "info" },
  proposed: { label: "Contribution proposée", tone: "info" },
  collaborative: { label: "Participation collaborative", tone: "info" },
  limited: { label: "Participation limitée", tone: "neutral" },
  unproven: { label: "Participation non démontrée", tone: "neutral" },
};

/** Names that usually denote exercises or throw-away repositories. Only a suggestion. */
const EXERCISE = /(^|[-_.])(test|tests|exercise|exercice|exo|tp\d*|td\d*|kata|hello[-_]?world|demo|tuto|tutorial|practice|sandbox|playground|sample|example|starter|boilerplate|learn|learning|course|cours|homework|assignment|copy|old|backup|tmp|temp)([-_.]|\d|$)/i;

const plural = (count, singular, pluralForm = `${singular}s`) => `${count} ${count > 1 ? pluralForm : singular}`;
const year = (date) => (date ? new Date(date).getFullYear() : null);
const period = (first, last) => {
  const a = year(first);
  const b = year(last);
  if (!a && !b) return "";
  return a && b && a !== b ? ` (${a}–${b})` : ` (${a ?? b})`;
};

export function isOwnedBy(repo, account) {
  if (!repo || !account) return false;
  if (repo.ownerGithubId && account.githubId) return String(repo.ownerGithubId) === String(account.githubId);
  return String(repo.ownerLogin ?? "").toLowerCase() === String(account.login ?? "").toLowerCase();
}

export function looksLikeExercise(name) {
  return EXERCISE.test(String(name ?? ""));
}

/**
 * @param {object} input
 * @param {object} input.repo        normalised repository
 * @param {{ githubId: string, login: string }[]} input.accounts  connected identities
 * @param {Record<string, { count: number, firstAt?: Date|string|null, lastAt?: Date|string|null }>} [input.contributions]
 *        by kind: commit, pull_request_merged, pull_request_open, pull_request_closed, review, issue
 * @param {{ aheadBy?: number|null, contributedToParent?: boolean }} [input.fork]
 * @param {number|null} [input.contributorsCount]
 */
export function qualifyRepository({ repo, accounts = [], contributions = {}, fork = {}, contributorsCount = null }) {
  const reasons = [];
  const c = (kind) => contributions[kind]?.count ?? 0;
  const commits = c("commit");
  const merged = c("pull_request_merged");
  const open = c("pull_request_open");
  const closed = c("pull_request_closed");
  const reviews = c("review");
  const issues = c("issue");
  const owner = accounts.some((account) => isOwnedBy(repo, account));
  let qualification = "unproven";
  let score = 5;
  let forkKind = repo.isFork ? "fork_only" : "none";

  if (owner && !repo.isFork) {
    qualification = "personal";
    score = 80;
    reasons.push({ code: "owner", text: `Dépôt dont vous êtes propriétaire (${repo.ownerLogin}).` });
  } else if (owner && repo.isFork) {
    if (fork.contributedToParent) {
      forkKind = "fork_contribution";
      qualification = "unproven";
      score = 5;
      reasons.push({
        code: "fork_contribution",
        text: `Fork utilisé pour proposer une contribution à ${repo.parentFullName ?? "son dépôt d'origine"} : le dépôt d'origine est listé séparément.`,
      });
    } else if (commits > 0 && (fork.aheadBy ?? 0) >= 20) {
      forkKind = "fork_independent";
      qualification = "independent_fork";
      score = 65;
      reasons.push({ code: "fork_independent", text: `Fork de ${repo.parentFullName ?? "un autre dépôt"} avec ${plural(fork.aheadBy, "commit")} d'avance : il a évolué en projet propre.` });
    } else if (commits > 0) {
      forkKind = "fork_modified";
      qualification = "code";
      score = 40;
      reasons.push({ code: "fork_modified", text: `Fork de ${repo.parentFullName ?? "un autre dépôt"} avec des modifications de votre part.` });
    } else {
      reasons.push({ code: "fork_only", text: `Simple fork de ${repo.parentFullName ?? "un autre dépôt"}, sans contribution détectée.` });
    }
  }

  if (!owner || repo.isFork) {
    if (merged > 0 && score < 70) {
      qualification = "integrated";
      score = 70;
    } else if (commits > 0 && score < 60 && !repo.isFork) {
      qualification = "code";
      score = 60;
    } else if (open + closed > 0 && score < 40) {
      qualification = "proposed";
      score = 40;
    } else if (reviews > 0 && score < 35) {
      qualification = "collaborative";
      score = 35;
    } else if (issues > 0 && score < 15) {
      qualification = "limited";
      score = 15;
    }
  }

  if (commits > 0)
    reasons.push({ code: "commit", text: `${plural(commits, "commit")} attribué${commits > 1 ? "s" : ""} à votre compte${period(contributions.commit?.firstAt, contributions.commit?.lastAt)}.` });
  if (merged > 0) reasons.push({ code: "pr_merged", text: `${plural(merged, "pull request fusionnée", "pull requests fusionnées")}.` });
  if (open > 0) reasons.push({ code: "pr_open", text: `${plural(open, "pull request ouverte", "pull requests ouvertes")}.` });
  if (closed > 0) reasons.push({ code: "pr_closed", text: `${plural(closed, "pull request fermée sans fusion", "pull requests fermées sans fusion")}.` });
  if (reviews > 0) reasons.push({ code: "review", text: `${plural(reviews, "revue de code", "revues de code")}.` });
  if (issues > 0) reasons.push({ code: "issue", text: `${plural(issues, "issue créée", "issues créées")}.` });

  if (!owner && commits + merged + open + closed + reviews + issues === 0) {
    reasons.push({
      code: "access",
      text:
        repo.ownerType === "Organization"
          ? `Dépôt accessible via l'organisation ${repo.ownerLogin} : l'accès ne prouve pas une contribution.`
          : "Dépôt accessible avec votre compte, sans contribution détectée.",
    });
  }

  // Bonus: sustained work, team context. Never turns weak evidence into a validated project.
  if (commits >= 50) score += 10;
  else if (commits >= 10) score += 5;
  if (owner && contributorsCount && contributorsCount > 1)
    reasons.push({ code: "team", text: `${contributorsCount} contributeurs sur ce dépôt : projet probablement réalisé en équipe.` });
  if (repo.isArchived) reasons.push({ code: "archived", text: "Dépôt archivé sur GitHub." });
  if (repo.isPrivate) reasons.push({ code: "private", text: "Dépôt privé : aucun lien ni contenu n'est publié sans votre validation." });

  const exercise = looksLikeExercise(repo.name);
  if (exercise) {
    score = Math.max(0, score - 25);
    reasons.push({ code: "exercise", text: "Le nom ressemble à un exercice ou un essai : à ignorer si ce n'est pas une réalisation." });
  }

  // Strong evidence becomes a "new" proposal; anything weaker must be confirmed.
  const strong = ["personal", "independent_fork", "integrated", "code"].includes(qualification) && forkKind !== "fork_modified";
  return {
    qualification,
    score: Math.min(100, score),
    state: strong && !exercise ? "new" : "candidate",
    forkKind,
    suggestIgnore: exercise || forkKind === "fork_only" || forkKind === "fork_contribution",
    reasons,
  };
}

/** Merges the contribution windows of several accounts / years for one repository. */
export function mergeContributionWindows(entries) {
  const result = {};
  for (const { kind, count, firstAt, lastAt } of entries) {
    const current = (result[kind] ??= { count: 0, firstAt: null, lastAt: null });
    current.count += count ?? 0;
    if (firstAt && (!current.firstAt || new Date(firstAt) < new Date(current.firstAt))) current.firstAt = new Date(firstAt);
    if (lastAt && (!current.lastAt || new Date(lastAt) > new Date(current.lastAt))) current.lastAt = new Date(lastAt);
  }
  return result;
}
