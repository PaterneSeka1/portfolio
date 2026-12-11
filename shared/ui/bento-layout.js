/**
 * Bento layout on a 6-column grid (lg): spans follow `pattern`, rows always
 * add up to 6 columns; an incomplete last row is completed by widening its
 * items, so any number of admin entries produces a full, varied grid.
 * @param {number} count
 * @param {number[]} [pattern]
 * @returns {number[]} column span (2, 3, 4 or 6) of each item
 */
export function bentoSpans(count, pattern = [4, 2, 2, 2, 2, 3, 3]) {
  const spans = []
  let row = []
  for (let i = 0; i < count; i++) {
    const span = pattern[i % pattern.length]
    const used = row.reduce((sum, value) => sum + value, 0)
    if (used + span > 6) {
      spans.push(...complete(row))
      row = []
    }
    row.push(span)
    if (row.reduce((sum, value) => sum + value, 0) === 6) {
      spans.push(...row)
      row = []
    }
  }
  if (row.length) spans.push(...complete(row))
  return spans
}

/** Widens a row to 6 columns: equal shares when possible, else the last item grows. */
function complete(row) {
  const used = row.reduce((sum, value) => sum + value, 0)
  if (used === 6) return row
  if (6 % row.length === 0) return row.map(() => 6 / row.length)
  return row.map((span, index) => (index === row.length - 1 ? span + 6 - used : span))
}

/** Tailwind classes for a span (literal strings so they are generated). */
export const BENTO_CLASS = {
  2: "md:col-span-1 lg:col-span-2",
  3: "md:col-span-1 lg:col-span-3",
  4: "md:col-span-2 lg:col-span-4",
  6: "md:col-span-2 lg:col-span-6",
}
