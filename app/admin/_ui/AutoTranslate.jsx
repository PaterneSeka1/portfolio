"use client"

import { useEffect, useId, useRef, useState } from "react"
import { AlertCircle, AlertTriangle, Languages, Loader2 } from "lucide-react"
import { translateFieldsAction, translationProviderAction } from "@/features/ai/actions/translate"
import { Button, cx } from "./primitives"

// Highlight for English fields filled by the machine, removed as soon as the admin edits them.
const AUTO_CLASSES = ["bg-amber-50!", "border-amber-300!"]

/** Sets an uncontrolled field's value so that React's onChange (dirty state) still fires. */
function setFieldValue(element, value) {
  const proto = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, "value").set.call(element, value)
  element.dispatchEvent(new Event("input", { bubbles: true }))
}

const labelOf = (form, name) => {
  const element = form.elements.namedItem(name)
  const id = element?.id
  const label = id ? form.querySelector(`label[for="${CSS.escape(id)}"]`) : null
  // Structured lists (ListField) carry their label on the hidden field.
  return (element?.dataset?.label || label?.textContent || name).replace(/\s*\(facultatif\)\s*$/i, "").trim()
}

/**
 * Explicit translation of the English fields of the surrounding form
 * (audit ADM-02). Nothing is sent when the form opens or a field is left:
 * the admin opens the panel, sees the configured provider and the exact
 * fields that will be sent, then confirms. Fields typed by hand during the
 * request are never overwritten. English fields whose French source changed
 * since the page was opened are flagged as possibly outdated.
 *
 * `pairs` is a list of { fr, en, kind } field names (see translationPairs()).
 * The component name is kept for the existing imports.
 */
export default function AutoTranslate({ pairs, className }) {
  const anchorRef = useRef(null)
  const initialFr = useRef(null)
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const [provider, setProvider] = useState(null)
  const [rows, setRows] = useState([])
  const [selected, setSelected] = useState(() => new Set())
  const [status, setStatus] = useState({ state: "idle" })

  const form = () => anchorRef.current?.closest("form") ?? null
  const read = (name) => {
    const element = form()?.elements.namedItem(name)
    return element && "value" in element ? element : null
  }

  // French values when the page opened: used to flag outdated translations (no network).
  useEffect(() => {
    const element = anchorRef.current?.closest("form")
    if (!element || initialFr.current) return
    initialFr.current = Object.fromEntries(pairs.map(({ fr }) => [fr, element.elements.namedItem(fr)?.value?.trim() ?? ""]))
  }, [pairs])

  function scan() {
    const element = form()
    if (!element) return []
    return pairs
      .map(({ fr, en }) => {
        const source = read(fr)?.value.trim() ?? ""
        const target = read(en)?.value.trim() ?? ""
        if (!source || !read(en)) return null
        const outdated = Boolean(target) && initialFr.current && initialFr.current[fr] !== undefined && initialFr.current[fr] !== source
        return { fr, en, label: labelOf(element, fr), source, target, empty: !target, outdated }
      })
      .filter(Boolean)
  }

  async function openPanel() {
    const found = scan()
    setRows(found)
    setSelected(new Set(found.filter((row) => row.empty || row.outdated).map((row) => row.en)))
    setStatus({ state: "idle" })
    setOpen(true)
    if (!provider) setProvider(await translationProviderAction().catch(() => ({ configured: false, label: "Fournisseur inconnu" })))
  }

  async function translate() {
    const chosen = rows.filter((row) => selected.has(row.en))
    if (!chosen.length) return
    setStatus({ state: "pending" })
    const result = await translateFieldsAction(chosen.map((row) => row.source)).catch(() => ({ error: "Traduction impossible (connexion)." }))
    if (result?.error) {
      setStatus({ state: "error", message: result.error })
      return
    }
    let filled = 0
    let skipped = 0
    chosen.forEach((row, index) => {
      const target = read(row.en)
      const source = read(row.fr)?.value.trim()
      if (!target || source !== row.source) {
        skipped += 1
        return
      }
      // Changed by hand since the panel opened: kept.
      if (target.value.trim() !== row.target) {
        skipped += 1
        return
      }
      const next = result.translations[index]
      if (!next) return
      setFieldValue(target, next)
      target.classList.add(...AUTO_CLASSES)
      const details = target.closest("details")
      if (details) details.open = true
      filled += 1
    })
    setStatus({ state: "done", filled, skipped })
    setOpen(false)
  }

  const characters = rows.filter((row) => selected.has(row.en)).reduce((sum, row) => sum + row.source.length, 0)

  return (
    <div ref={anchorRef} className={cx("rounded-lg bg-navy/4 px-3 py-2.5 text-sm text-navy/70", className)}>
      {/* Phones: full-width text, button underneath (no squeezed column next to the button). */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <Languages size={16} className="hidden shrink-0 sm:block" aria-hidden="true" />
        <p className="min-w-0 flex-1 leading-relaxed" aria-live="polite">
          {status.state === "done"
            ? `${status.filled} champ${status.filled > 1 ? "s" : ""} traduit${status.filled > 1 ? "s" : ""} : relisez les champs surlignés, puis enregistrez.${status.skipped ? ` ${status.skipped} champ(s) modifié(s) entre-temps conservé(s).` : ""}`
            : "Traduction sur demande uniquement : rien n'est envoyé tant que vous ne lancez pas la traduction."}
        </p>
        <Button variant="secondary" size="sm" className="max-sm:w-full" aria-expanded={open} aria-controls={panelId} onClick={() => (open ? setOpen(false) : openPanel())}>
          <Languages size={15} aria-hidden="true" className="sm:hidden" />
          Traduire…
        </Button>
      </div>
      {open && (
        <div id={panelId} className="mt-3 space-y-3 rounded-lg border border-gray-200 bg-white p-3">
          <p className="text-xs">
            <span className="font-medium text-navy">Fournisseur : </span>
            {provider ? provider.label : "…"}
          </p>
          {rows.length === 0 ? (
            <p className="text-xs">Aucun champ français rempli à traduire.</p>
          ) : (
            <fieldset>
              <legend className="mb-1 text-xs font-medium text-navy">Champs envoyés (texte français uniquement)</legend>
              <ul className="max-h-56 space-y-1 overflow-y-auto">
                {rows.map((row) => (
                  <li key={row.en}>
                    <label className="flex items-start gap-2 text-xs">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 accent-accent"
                        checked={selected.has(row.en)}
                        onChange={(event) =>
                          setSelected((current) => {
                            const next = new Set(current)
                            if (event.target.checked) next.add(row.en)
                            else next.delete(row.en)
                            return next
                          })
                        }
                      />
                      <span className="min-w-0">
                        <span className="font-medium text-navy">{row.label}</span>
                        {row.outdated && (
                          <span className="ml-1 inline-flex items-center gap-1 text-amber-700">
                            <AlertTriangle size={12} aria-hidden="true" />
                            traduction possiblement obsolète (le français a changé)
                          </span>
                        )}
                        {!row.empty && !row.outdated && <span className="ml-1 text-navy/65">— déjà traduit, sera remplacé si coché</span>}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          )}
          {status.state === "error" && (
            <p role="alert" className="flex items-center gap-1.5 text-xs text-red-700">
              <AlertCircle size={14} aria-hidden="true" />
              {status.message}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="accent"
              disabled={!provider?.configured || selected.size === 0 || status.state === "pending"}
              onClick={translate}
            >
              {status.state === "pending" ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : null}
              Traduire {selected.size} champ{selected.size > 1 ? "s" : ""} ({characters} caractères)
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Annuler
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
