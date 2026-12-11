/**
 * Push events derived from a finished GitHub sync run (counters only: never a
 * repository name). Called once per completed run by features/github/sync.js.
 */
export function githubEventsFromRun(run) {
  if (!run) return [];
  const counters = run.counters ?? {};
  const errors = Array.isArray(run.errors) ? run.errors : [];
  const events = [];
  if (counters.discoveriesNew > 0) events.push(["github.projects", { count: counters.discoveriesNew }]);
  // Candidates: weak evidence of participation (collaborations, contributions) to confirm.
  if (counters.candidatesNew > 0) events.push(["github.collaborations", { count: counters.candidatesNew }]);
  const accountIssue = errors.some((error) => String(error?.scope ?? "").startsWith("Compte"));
  if (accountIssue) events.push(["github.account", {}]);
  else if (errors.length > 0 && run.status === "partial") events.push(["github.sync_issue", {}]);
  return events;
}

export async function notifyGitHubRun(run) {
  const events = githubEventsFromRun(run);
  if (events.length === 0) return [];
  const { notifySafely } = await import("../server/send.js");
  return Promise.all(events.map(([event, data]) => notifySafely(event, data)));
}
