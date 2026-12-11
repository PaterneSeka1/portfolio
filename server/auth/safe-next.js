import { SESSION_FREE_PATHS } from "./logout.js";

/**
 * Destination after login: only a path of the administration (open redirect
 * protection). "/admin" or "/admin/…", no protocol-relative URL, no backslash
 * or control character, never the login or the session routes.
 */
export function safeNext(value) {
  const next = typeof value === "string" ? value.trim() : "";
  if (!next || next.length > 512) return "/admin";
  if (/[\\\u0000-\u001f]/.test(next) || next.startsWith("//")) return "/admin";
  const path = next.split(/[?#]/)[0];
  if (path !== "/admin" && !path.startsWith("/admin/")) return "/admin";
  if (path.startsWith("/admin/login") || SESSION_FREE_PATHS.includes(path)) return "/admin";
  return next;
}
