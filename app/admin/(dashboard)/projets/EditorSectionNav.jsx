"use client"

import { useState } from "react"
import { ChevronDown, ChevronLeft, ChevronRight, Circle, CircleAlert, CircleCheck, CircleDashed } from "lucide-react"
import { SECTION_STATUS } from "@/features/projects/domain/section-status"
import { BottomSheet } from "../../_ui/overlays"
import { cx } from "../../_ui/primitives"

const STATUS_ICON = {
  empty: { icon: Circle, className: "text-navy/40" },
  progress: { icon: CircleDashed, className: "text-accent" },
  complete: { icon: CircleCheck, className: "text-emerald-600" },
  error: { icon: CircleAlert, className: "text-red-600" },
}

/** Status of a section: icon plus a text for screen readers (or visible with `withLabel`). */
export function SectionStatusIcon({ status, withLabel = false, size = 16 }) {
  if (!status) return <span aria-hidden="true" className="inline-block shrink-0" style={{ width: size }} />
  const { icon: Icon, className } = STATUS_ICON[status]
  const label = SECTION_STATUS[status].label
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <Icon size={size} aria-hidden="true" className={className} />
      <span className={withLabel ? cx("text-xs", status === "error" ? "text-red-700" : "text-navy/65") : "sr-only"}>{label}</span>
    </span>
  )
}

/**
 * Mobile: one compact bar under the app bar. It names the active section in full and opens the
 * list of every section (free navigation, nothing is locked).
 */
export function MobileSectionPicker({ sections, active, statuses, onSelect }) {
  const [open, setOpen] = useState(false)
  const index = Math.max(0, sections.findIndex((section) => section.id === active))
  const current = sections[index]
  const previous = sections[index - 1]
  const next = sections[index + 1]
  return (
    <div className="sticky top-[calc(var(--admin-topbar-h)+var(--safe-top))] z-20 -mx-4 mb-4 border-b border-gray-200 bg-[#f5f6f8]/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="admin-press flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl bg-white px-3 text-left ring-1 ring-inset ring-gray-200"
        >
          <SectionStatusIcon status={statuses[current.id]} size={18} />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-medium uppercase tracking-wide text-navy/60">
              Section {index + 1} sur {sections.length}
            </span>
            <span className="block truncate text-[15px] font-semibold text-navy">{current.label}</span>
          </span>
          <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-navy/60" />
          <span className="sr-only">: changer de section</span>
        </button>
        <button
          type="button"
          onClick={() => previous && onSelect(previous.id)}
          disabled={!previous}
          aria-label={previous ? `Section précédente : ${previous.label}` : "Section précédente"}
          className="admin-press inline-flex h-12 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-navy ring-1 ring-inset ring-gray-200 disabled:opacity-40"
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => next && onSelect(next.id)}
          disabled={!next}
          aria-label={next ? `Section suivante : ${next.label}` : "Section suivante"}
          className="admin-press inline-flex h-12 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-navy ring-1 ring-inset ring-gray-200 disabled:opacity-40"
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Sections de la réalisation">
        <p className="mb-2 px-1 text-xs text-navy/65">Toutes les sections restent accessibles. Votre saisie est conservée quand vous changez de section.</p>
        <ul className="divide-y divide-gray-100">
          {sections.map((section, position) => {
            const status = statuses[section.id]
            const isActive = section.id === active
            return (
              <li key={section.id}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    onSelect(section.id)
                  }}
                  aria-current={isActive ? "step" : undefined}
                  className={cx("admin-press flex min-h-13 w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left", isActive ? "bg-accent/8" : "hover:bg-gray-50")}
                >
                  <span className="w-5 shrink-0 text-right text-xs tabular-nums text-navy/60">{position + 1}</span>
                  <span className={cx("min-w-0 flex-1 text-[15px]", isActive ? "font-semibold text-navy" : "text-navy")}>{section.label}</span>
                  <SectionStatusIcon status={status} withLabel />
                </button>
              </li>
            )
          })}
        </ul>
      </BottomSheet>
    </div>
  )
}

/** Desktop: vertical list of the sections with their status (the form stays one long page). */
export function DesktopSectionNav({ sections, active, statuses, onSelect }) {
  return (
    <nav aria-label="Sections du formulaire" className="hidden lg:block">
      <ul className="sticky top-8 space-y-0.5 text-sm">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              onClick={(event) => {
                event.preventDefault()
                onSelect(section.id)
              }}
              aria-current={active === section.id ? "true" : undefined}
              className={cx(
                "flex items-center gap-2 rounded-md px-2.5 py-1.5 transition-colors",
                active === section.id ? "bg-white font-medium text-navy shadow-sm" : "text-navy/70 hover:text-navy"
              )}
            >
              <SectionStatusIcon status={statuses[section.id]} size={14} />
              <span className="min-w-0 flex-1">{section.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Mobile: previous / next at the end of the active section, with the names of both sections. */
export function SectionStepper({ sections, active, onSelect }) {
  const index = sections.findIndex((section) => section.id === active)
  const previous = sections[index - 1]
  const next = sections[index + 1]
  return (
    <nav aria-label="Changer de section" className="grid grid-cols-2 gap-2 lg:hidden">
      {previous ? (
        <button
          type="button"
          onClick={() => onSelect(previous.id)}
          className="admin-press flex min-h-14 min-w-0 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-left"
        >
          <ChevronLeft size={18} aria-hidden="true" className="shrink-0 text-navy/60" />
          <span className="min-w-0">
            <span className="block text-[11px] text-navy/60">Précédente</span>
            <span className="block truncate text-sm font-medium text-navy">{previous.label}</span>
          </span>
        </button>
      ) : (
        <span />
      )}
      {next && (
        <button
          type="button"
          onClick={() => onSelect(next.id)}
          className="admin-press col-start-2 flex min-h-14 min-w-0 items-center justify-end gap-2 rounded-xl border border-gray-200 bg-white px-3 text-right"
        >
          <span className="min-w-0">
            <span className="block text-[11px] text-navy/60">Suivante</span>
            <span className="block truncate text-sm font-medium text-navy">{next.label}</span>
          </span>
          <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-navy/60" />
        </button>
      )}
    </nav>
  )
}
