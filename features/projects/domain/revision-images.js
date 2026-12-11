/**
 * Screenshots belong to a project revision (audit S01). Pure functions, no I/O.
 *
 * Storage model:
 * - `ProjectImage` rows hold the files. `isLive` marks the rows of the public
 *   version; rows prepared for a pending revision, or kept only for the
 *   previous version, have `isLive = false` and are never served publicly.
 * - The pending selection of a published project lives in `Project.pendingImages`
 *   (kept apart from the text revision so screenshot actions never conflict
 *   with text edits). `previousRevision` carries an `images` list too.
 *   A list is the ordered selection with its texts: `[{ id, alt, caption, device }]`.
 *   Absent list = "screenshots unchanged".
 */

const clean = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const DEVICES = new Set(["desktop", "mobile"]);
const MAX_IMAGES = 60;

/** One entry of a revision image list, normalised. */
export function toImageEntry(image) {
  return {
    id: String(image.id),
    alt: clean(image.alt, 200) || null,
    caption: clean(image.caption, 200) || null,
    device: DEVICES.has(image.device) ? image.device : null,
  };
}

/** Ordered list of the public screenshots of a project (from its rows). */
export function liveImageList(rows) {
  return [...(rows ?? [])]
    .filter((row) => row.isLive !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map(toImageEntry);
}

/** Validated image list of a stored revision, or null when the revision does not carry one. */
export function revisionImageList(revision) {
  if (!revision || !Array.isArray(revision.images)) return null;
  const seen = new Set();
  const list = [];
  for (const item of revision.images.slice(0, MAX_IMAGES)) {
    if (!item || typeof item !== "object" || typeof item.id !== "string" || seen.has(item.id)) continue;
    seen.add(item.id);
    list.push(toImageEntry(item));
  }
  return list;
}

/**
 * Rows as a given image list presents them: order and texts from the list,
 * files from the rows. Ids without a row are skipped.
 */
export function composeImages(rows, list) {
  const byId = new Map((rows ?? []).map((row) => [row.id, row]));
  const result = [];
  list.forEach((entry, order) => {
    const row = byId.get(entry.id);
    if (!row) return;
    result.push({ ...row, alt: entry.alt ?? row.alt, caption: entry.caption, device: entry.device, order });
  });
  return result;
}

/** Pending selection of a project (`pendingImages` column), or null. */
export function pendingImageList(project) {
  return Array.isArray(project?.pendingImages) ? revisionImageList({ images: project.pendingImages }) : null;
}

/** Screenshots shown by the editor / preview: pending list when there is one, else the public rows. */
export function effectiveImages(rows, list) {
  if (list) return composeImages(rows, list);
  return [...(rows ?? [])].filter((row) => row.isLive !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/**
 * Applies a mutation to the working image list of a published project.
 * @param {{ images?: object[], pendingImages?: unknown }} project  rows + pending selection
 * @param {(list: ReturnType<typeof toImageEntry>[]) => ReturnType<typeof toImageEntry>[]} mutate
 */
export function nextPendingImages(project, mutate) {
  const current = pendingImageList(project) ?? liveImageList(project.images);
  return mutate(current.map((entry) => ({ ...entry }))).map(toImageEntry);
}

/** Moves one entry: "cover" (first), "up" or "down". */
export function moveEntry(list, id, direction) {
  const index = list.findIndex((entry) => entry.id === id);
  if (index < 0) return null;
  const next = [...list];
  const [moved] = next.splice(index, 1);
  const target = direction === "cover" ? 0 : direction === "up" ? Math.max(0, index - 1) : Math.min(next.length, index + 1);
  next.splice(target, 0, moved);
  return next;
}

/** Reorders a list by ids; null when the ids do not match exactly. */
export function reorderEntries(list, ids) {
  if (!Array.isArray(ids) || ids.length !== list.length) return null;
  const byId = new Map(list.map((entry) => [entry.id, entry]));
  if (!ids.every((id) => byId.has(id)) || new Set(ids).size !== ids.length) return null;
  return ids.map((id) => byId.get(id));
}

/**
 * Plan applied when a revision with an image list becomes the public version.
 * @param {object[]} rows      every row of the project
 * @param {ReturnType<typeof toImageEntry>[]} list  the list becoming public
 * @param {Set<string>} keepIds rows still referenced elsewhere (previous version, pending)
 * @returns {{ updates: { id: string, data: object }[], retire: string[], remove: object[] }}
 */
export function planImagePublication(rows, list, keepIds = new Set()) {
  const wanted = new Map(list.map((entry, order) => [entry.id, { ...entry, order }]));
  const updates = [];
  const retire = [];
  const remove = [];
  for (const row of rows ?? []) {
    const entry = wanted.get(row.id);
    if (entry) {
      updates.push({ id: row.id, data: { alt: entry.alt ?? row.alt, caption: entry.caption, device: entry.device, order: entry.order, isLive: true } });
    } else if (keepIds.has(row.id)) {
      if (row.isLive !== false) retire.push(row.id);
    } else {
      remove.push(row);
    }
  }
  return { updates, retire, remove };
}

/** Ids referenced by image lists or revisions carrying one (for row retention). */
export function referencedImageIds(...sources) {
  const ids = new Set();
  for (const source of sources) {
    const list = Array.isArray(source) ? revisionImageList({ images: source }) : revisionImageList(source);
    for (const entry of list ?? []) ids.add(entry.id);
  }
  return ids;
}
