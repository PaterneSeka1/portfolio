/**
 * Pure operations of the structured list field (app/admin/_ui/ListField.jsx). The stored format
 * is unchanged: one item per line, parsed by `lines()` (shared/forms/form-fields.js).
 */

/** An item never holds a line break: it would become two items once saved. */
export const cleanItem = (text) => String(text ?? "").replace(/\r?\n/g, " ");

/** Value of the hidden field: filled items, trimmed, one per line. */
export const serializeItems = (texts) =>
  texts
    .map((text) => cleanItem(text).trim())
    .filter(Boolean)
    .join("\n");

/** Returns a copy with the item at `index` swapped with its neighbour (`delta` = -1 or 1). */
export function moveItem(list, index, delta) {
  const target = index + delta;
  if (index < 0 || target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/**
 * Inserts `created` after `index`; when `replace` is true the item at `index` is replaced
 * (pasting several lines into an empty item).
 */
export function insertItems(list, index, created, replace = false) {
  return [...list.slice(0, replace ? index : index + 1), ...created, ...list.slice(index + 1)];
}
