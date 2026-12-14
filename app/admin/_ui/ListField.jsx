"use client"

import { useEffect, useId, useRef, useState } from "react"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { lines } from "@/shared/forms/form-fields"
import { cleanItem, insertItems, moveItem, serializeItems } from "@/shared/forms/list-items"
import { DropdownMenu } from "./overlays"
import { Button, IconButton, cx } from "./primitives"

// Stable keys for the items (focus and moves), unique across every list of the page.
let lastId = 0
const make = (text = "") => ({ id: ++lastId, text })

/**
 * Structured list (objectives, constraints, features…): one input per item, added, edited,
 * moved and removed individually. Storage is unchanged: the hidden field holds one item per
 * line, exactly what the former textarea sent (kind "lines" in shared/forms/form-fields.js).
 *
 * Keyboard: Enter adds an item below, Backspace on an empty item removes it, Alt+↑/↓ moves it.
 * Pasting several lines creates one item per line.
 */
export default function ListField({ name, label, description, defaultValue = "", itemLabel = "Élément", addLabel = "Ajouter", onChange, optional = true }) {
  const baseId = useId()
  const [items, setItems] = useState(() => {
    const initial = lines(defaultValue)
    return (initial.length ? initial : [""]).map((text) => make(text))
  })
  const refs = useRef(new Map())
  const pendingFocus = useRef(null)

  useEffect(() => {
    if (!pendingFocus.current) return
    const { id, atEnd } = pendingFocus.current
    pendingFocus.current = null
    const element = refs.current.get(id)
    if (!element) return
    element.focus()
    if (atEnd) element.setSelectionRange(element.value.length, element.value.length)
  }, [items])

  const update = (next, focus = null) => {
    pendingFocus.current = focus
    setItems(next.length ? next : [make()])
    onChange?.()
  }
  const indexOf = (id) => items.findIndex((item) => item.id === id)
  const setText = (id, text) => update(items.map((item) => (item.id === id ? { ...item, text: cleanItem(text) } : item)))
  const insertAfter = (id, texts = [""], replace = false) => {
    const created = texts.map((text) => make(text))
    update(insertItems(items, indexOf(id), created, replace), { id: created.at(-1).id, atEnd: true })
  }
  const remove = (id) => {
    const index = indexOf(id)
    const next = items.filter((item) => item.id !== id)
    const neighbour = next[Math.max(0, index - 1)]
    update(next, neighbour ? { id: neighbour.id, atEnd: true } : null)
  }
  const move = (id, delta) => {
    const next = moveItem(items, indexOf(id), delta)
    if (next !== items) update(next, { id, atEnd: false })
  }

  const serialized = serializeItems(items.map((item) => item.text))
  const filled = items.filter((item) => item.text.trim()).length

  return (
    <fieldset aria-describedby={description ? `${baseId}-description` : undefined}>
      <legend className="mb-1.5 flex items-baseline gap-1.5 text-sm font-medium text-navy">
        {label}
        {optional && <span className="text-xs font-normal text-navy/65">facultatif</span>}
      </legend>
      {description && (
        <p id={`${baseId}-description`} className="-mt-0.5 mb-2 text-xs leading-relaxed text-navy/70">
          {description}
        </p>
      )}
      {/* data-section-field: read by the editor progress; data-label: read by AutoTranslate. */}
      <input type="hidden" id={name} name={name} value={serialized} data-section-field="" data-label={label} />
      <ol className="space-y-2">
        {items.map((item, index) => {
          const inputId = `${baseId}-${item.id}`
          const first = index === 0
          const last = index === items.length - 1
          return (
            <li key={item.id} className="flex items-start gap-1.5">
              <span aria-hidden="true" className="mt-3 w-5 shrink-0 text-right text-xs tabular-nums text-navy/60">
                {index + 1}.
              </span>
              <label htmlFor={inputId} className="sr-only">
                {itemLabel} {index + 1} sur {items.length}
              </label>
              <textarea
                id={inputId}
                ref={(element) => {
                  if (element) refs.current.set(item.id, element)
                  else refs.current.delete(item.id)
                }}
                rows={1}
                value={item.text}
                onChange={(event) => setText(item.id, event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    insertAfter(item.id)
                  } else if (event.key === "Backspace" && !item.text && items.length > 1) {
                    event.preventDefault()
                    remove(item.id)
                  } else if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
                    event.preventDefault()
                    move(item.id, event.key === "ArrowUp" ? -1 : 1)
                  }
                }}
                onPaste={(event) => {
                  const parts = lines(event.clipboardData.getData("text"))
                  if (parts.length < 2) return
                  event.preventDefault()
                  // Several lines pasted: the first fills this item (when empty), the others follow it.
                  insertAfter(item.id, parts, !item.text.trim())
                }}
                className={cx(
                  "field-sizing-content block min-h-11 w-full min-w-0 flex-1 resize-none rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base leading-snug text-navy shadow-sm",
                  "focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 sm:text-[15px]"
                )}
              />
              {/* Desktop: direct buttons; phones: one menu button to keep the input wide. */}
              <span className="hidden shrink-0 items-center sm:flex">
                <IconButton label={`Monter ${itemLabel.toLowerCase()} ${index + 1}`} icon={ArrowUp} size={16} disabled={first} onClick={() => move(item.id, -1)} />
                <IconButton label={`Descendre ${itemLabel.toLowerCase()} ${index + 1}`} icon={ArrowDown} size={16} disabled={last} onClick={() => move(item.id, 1)} />
                <IconButton label={`Supprimer ${itemLabel.toLowerCase()} ${index + 1}`} icon={Trash2} size={16} tone="danger" onClick={() => remove(item.id)} />
              </span>
              <span className="shrink-0 sm:hidden">
                <DropdownMenu
                  label={`Actions pour ${itemLabel.toLowerCase()} ${index + 1}`}
                  items={[
                    !first && { key: "up", label: "Monter", icon: ArrowUp, onSelect: () => move(item.id, -1) },
                    !last && { key: "down", label: "Descendre", icon: ArrowDown, onSelect: () => move(item.id, 1) },
                    { key: "delete", label: "Supprimer", icon: Trash2, danger: true, onSelect: () => remove(item.id) },
                  ]}
                />
              </span>
            </li>
          )
        })}
      </ol>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-6.5">
        <Button variant="secondary" size="sm" onClick={() => insertAfter(items.at(-1).id)}>
          <Plus size={15} aria-hidden="true" />
          {addLabel}
        </Button>
        <span className="text-xs text-navy/65" aria-live="polite">
          {filled ? `${filled} ${filled > 1 ? "éléments" : "élément"}` : "Aucun élément"}
        </span>
      </div>
    </fieldset>
  )
}
