/** App badge value from real counts: never negative, never invented (pure). */
export function badgeCount({ unread = 0, detected = 0 } = {}) {
  const total = Math.max(0, Number(unread) || 0) + Math.max(0, Number(detected) || 0);
  return Math.min(total, 999);
}
