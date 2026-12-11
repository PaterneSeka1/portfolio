/**
 * Login throttle shared by every server instance (audit S13):
 * - 5 failures for one IP + e-mail within 15 minutes lock that pair;
 * - 20 failures for one e-mail (any IP) within 15 minutes lock the account
 *   for everyone, which bounds distributed guessing.
 * The password remains the real protection; this slows brute force down.
 */
import { clear, hit, peek, secondsLeft } from "@/server/security/rate-limit";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PAIR_FAILURES = 5;
const MAX_ACCOUNT_FAILURES = 20;

const keys = (ip, email) => {
  const account = String(email).toLowerCase();
  return { pair: `login:${ip}:${account}`, account: `login-account:${account}` };
};

/** Seconds to wait before a new attempt is allowed (0 when allowed). */
export async function checkLoginThrottle(ip, email) {
  const { pair, account } = keys(ip, email);
  const [pairState, accountState] = await Promise.all([peek(pair), peek(account)]);
  if (pairState.count >= MAX_PAIR_FAILURES) return secondsLeft(pairState);
  if (accountState.count >= MAX_ACCOUNT_FAILURES) return secondsLeft(accountState);
  return 0;
}

export async function recordLoginFailure(ip, email) {
  const { pair, account } = keys(ip, email);
  await Promise.all([hit(pair, WINDOW_MS), hit(account, WINDOW_MS)]);
}

export async function clearLoginFailures(ip, email) {
  await clear(keys(ip, email).pair);
}
