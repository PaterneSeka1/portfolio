"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { ArrowRight, CornerDownLeft, Download, FileText, Globe, LayoutGrid } from "lucide-react"
import { usePageTransition } from "@/shared/motion/hooks/usePageTransition"
import { localePath, stripLocale } from "@/shared/i18n/config"
import "./command-palette.css"

/** Lower-case, accents removed: "Réalisations" matches "realisations". */
const normalize = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

const PAGES = [
  ["home", "/"],
  ["work", "/work"],
  ["expertise", "/expertise"],
  ["about", "/about"],
  ["contact", "/contact"],
]

/**
 * Command palette dialog (loaded on demand by CommandPalette).
 * Native <dialog> + showModal(): focus trap, Escape and inert background come
 * from the browser. Combobox pattern: the input keeps focus, arrows move the
 * active option (aria-activedescendant), Enter opens it.
 */
export default function CommandPaletteDialog({ open, onClose, locale, nav, palette, projects = [], cvUrl }) {
  const dialogRef = useRef(null)
  const inputRef = useRef(null)
  const listId = useId()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const pathname = usePathname() ?? "/"
  const { navigate } = usePageTransition()

  const items = useMemo(() => {
    const current = stripLocale(pathname)
    const otherLocale = locale === "fr" ? "en" : "fr"
    const entries = [
      ...PAGES.map(([key, path]) => ({ id: `page-${key}`, group: palette.pages, label: nav[key], href: localePath(locale, path), icon: LayoutGrid, current: current === path })),
      { id: "page-legal", group: palette.pages, label: palette.legal, href: localePath(locale, "/legal"), icon: FileText, current: current === "/legal" },
      { id: "page-privacy", group: palette.pages, label: palette.privacy, href: localePath(locale, "/privacy"), icon: FileText, current: current === "/privacy" },
      ...projects.map((project) => ({
        id: `project-${project.slug}`,
        group: palette.projects,
        label: project.title,
        href: localePath(locale, `/work/${project.slug}`),
        icon: ArrowRight,
        current: current === `/work/${project.slug}`,
      })),
      { id: "action-language", group: palette.actions, label: nav.switchLanguage, href: localePath(otherLocale, current), icon: Globe, lang: otherLocale },
      ...(cvUrl ? [{ id: "action-cv", group: palette.actions, label: nav.downloadResume, href: cvUrl, icon: Download, download: true }] : []),
    ]
    const terms = normalize(query).split(/\s+/).filter(Boolean)
    if (!terms.length) return entries
    return entries.filter((entry) => {
      const haystack = normalize(`${entry.label} ${entry.group}`)
      return terms.every((term) => haystack.includes(term))
    })
  }, [cvUrl, locale, nav, palette, pathname, projects, query])

  // Open / close the native dialog with the `open` prop.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      inputRef.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  // Keep the active option visible.
  useEffect(() => {
    dialogRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" })
  }, [active])

  // Every close path (Escape, backdrop, choice, shortcut) fires the native
  // "close" event: the search is reset there.
  const handleClose = () => {
    setQuery("")
    setActive(0)
    onClose()
  }

  const choose = (item) => {
    if (!item) return
    dialogRef.current?.close()
    if (item.download) {
      const link = document.createElement("a")
      link.href = item.href
      link.download = ""
      link.dataset.track = "cv_download"
      link.dataset.trackFrom = "palette"
      document.body.append(link)
      link.click()
      link.remove()
      return
    }
    if (item.current) return
    navigate(item.href)
  }

  const onKeyDown = (event) => {
    const last = items.length - 1
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActive((index) => (index >= last ? 0 : index + 1))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setActive((index) => (index <= 0 ? last : index - 1))
    } else if (event.key === "Home") {
      event.preventDefault()
      setActive(0)
    } else if (event.key === "End") {
      event.preventDefault()
      setActive(last)
    } else if (event.key === "Enter") {
      event.preventDefault()
      choose(items[active])
    }
  }

  let previousGroup = null
  return (
    <dialog
      ref={dialogRef}
      className="pm-palette"
      aria-label={palette.title}
      onClose={handleClose}
      onClick={(event) => {
        // Click on the backdrop (the dialog box itself, outside the panel).
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <div className="pm-palette-panel">
        <div className="pm-palette-search">
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={items[active] ? `${listId}-${items[active].id}` : undefined}
            aria-label={palette.placeholder}
            placeholder={palette.placeholder}
            autoComplete="off"
            spellCheck="false"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
          />
          <kbd aria-hidden="true">Esc</kbd>
        </div>
        <ul id={listId} role="listbox" aria-label={palette.title} className="pm-palette-list">
          {items.length === 0 && (
            <li role="presentation" className="pm-palette-empty">
              {palette.empty}
            </li>
          )}
          {items.map((item, index) => {
            const Icon = item.icon
            const heading = item.group !== previousGroup ? item.group : null
            previousGroup = item.group
            return (
              <li key={item.id} role="presentation">
                {heading && (
                  <p className="pm-palette-group" aria-hidden="true">
                    {heading}
                  </p>
                )}
                <div
                  id={`${listId}-${item.id}`}
                  role="option"
                  aria-selected={index === active}
                  aria-current={item.current ? "page" : undefined}
                  lang={item.lang}
                  data-index={index}
                  className="pm-palette-option"
                  style={{ "--i": Math.min(index, 10) }}
                  onPointerMove={() => setActive(index)}
                  onClick={() => choose(item)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.current ? <span className="pm-palette-dot" aria-hidden="true" /> : <CornerDownLeft size={14} aria-hidden="true" className="pm-palette-enter" />}
                </div>
              </li>
            )
          })}
        </ul>
        <p className="pm-palette-hint" aria-hidden="true">
          {palette.hint}
        </p>
      </div>
    </dialog>
  )
}
