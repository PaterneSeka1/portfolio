/**
 * Progress of one section of the project editor, computed from the real values of the form
 * (never simulated). Pure functions: the DOM reading lives in the editor component.
 *
 * - "error"    : a field of the section is flagged invalid by the server;
 * - "empty"    : nothing filled yet (not started);
 * - "complete" : every required field is filled; a section without required field is complete
 *                once all its fields are filled;
 * - "progress" : anything in between.
 */

export const SECTION_STATUS = {
  empty: { label: "Non commencée", tone: "neutral" },
  progress: { label: "En cours", tone: "info" },
  complete: { label: "Complète", tone: "success" },
  error: { label: "À corriger", tone: "danger" },
}

/**
 * @param {{ total: number, filled: number, required?: number, requiredFilled?: number, invalid?: number }} counts
 * @returns {"error" | "empty" | "progress" | "complete" | null} null when the section has nothing to measure
 */
export function sectionStatus({ total, filled, required = 0, requiredFilled = 0, invalid = 0 }) {
  if (invalid > 0) return "error"
  if (!total) return null
  if (filled <= 0) return "empty"
  if (required > 0) return requiredFilled >= required ? "complete" : "progress"
  return filled >= total ? "complete" : "progress"
}

/**
 * Counts the measurable fields of a list of controls (inputs, textareas, selects).
 * Checkboxes sharing a name count as one group (filled when one is checked); a lone checkbox
 * (switch) is a setting, not content, and is ignored. A select counts only when it offers an
 * empty choice (otherwise it is always "filled" and says nothing about progress).
 *
 * @param {Array<{ name: string, type?: string, value?: string, checked?: boolean, required?: boolean, invalid?: boolean, hasEmptyOption?: boolean }>} controls
 */
export function countFields(controls) {
  const groups = new Map()
  for (const control of controls) {
    if (control.type === "checkbox") {
      const group = groups.get(control.name) ?? { size: 0, checked: false, invalid: false }
      group.size += 1
      group.checked ||= Boolean(control.checked)
      group.invalid ||= Boolean(control.invalid)
      groups.set(control.name, group)
    }
  }
  const counts = { total: 0, filled: 0, required: 0, requiredFilled: 0, invalid: 0 }
  const seenGroups = new Set()
  for (const control of controls) {
    if (control.invalid) counts.invalid += 1
    if (control.type === "checkbox") {
      const group = groups.get(control.name)
      if (group.size < 2 || seenGroups.has(control.name)) continue
      seenGroups.add(control.name)
      counts.total += 1
      if (group.checked) counts.filled += 1
      continue
    }
    if (control.type === "select" && !control.hasEmptyOption && !control.required) continue
    const filled = String(control.value ?? "").trim() !== ""
    counts.total += 1
    if (filled) counts.filled += 1
    if (control.required) {
      counts.required += 1
      if (filled) counts.requiredFilled += 1
    }
  }
  return counts
}
