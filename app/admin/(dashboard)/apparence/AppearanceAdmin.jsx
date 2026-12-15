"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, CalendarClock, ChevronLeft, ChevronRight, Copy, Eye, Pencil, Plus, Trash2 } from "lucide-react"
import { Badge, Button, Card, CardHeader, Select, TextInput, cx } from "../../_ui/primitives"
import { DropdownMenu, useAction, useConfirm } from "../../_ui/overlays"
import {
  clearAppearanceOverrideAction,
  deleteAppearanceEventAction,
  duplicateAppearanceEventAction,
  saveAppearanceSettingsAction,
  setAppearanceEventStatusAction,
  setAppearanceOverrideAction,
} from "@/features/appearance/actions"
import { MODES } from "../../../../features/appearance/domain/resolve.js"
import { THEMES } from "../../../../features/appearance/domain/themes.js"
import AppearancePreview from "./AppearancePreview"
import EventEditor from "./EventEditor"

const SOURCE_LABELS = { off: "Désactivé", override: "Dérogation manuelle", event: "Calendrier", default: "Aucun événement" }
const MONTHS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."]
const BAR_COLORS = { christmas: "bg-amber-500", "new-year": "bg-violet-500", easter: "bg-teal-500", valentine: "bg-rose-500", custom: "bg-blue-500", normal: "bg-gray-400" }
const themeLabel = (key) => THEMES[key]?.label ?? key

function DecisionSummary({ decision, timezone, title }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-wide text-navy/65">{title}</p>
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-heading text-lg font-semibold text-navy">{themeLabel(decision.theme)}</span>
        <Badge tone={decision.source === "event" ? "accent" : decision.source === "override" ? "warning" : "neutral"}>{SOURCE_LABELS[decision.source]}</Badge>
      </p>
      <p className="text-sm text-navy/70">{decision.reason}</p>
      <p className="flex items-center gap-1.5 text-sm text-navy/70">
        <CalendarClock size={14} aria-hidden="true" />
        {decision.nextTransitionLocal ? `Prochaine transition : ${decision.nextTransitionLocal} (${timezone})` : "Aucune transition programmée."}
      </p>
      {decision.collisions.length > 0 && (
        <p className="flex items-start gap-1.5 text-sm text-amber-800">
          <AlertTriangle size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
          En concurrence : {decision.collisions.map((item) => `${item.title}${item.samePriority ? " (même priorité)" : ""}`).join(", ")}.
        </p>
      )}
    </div>
  )
}

export default function AppearanceAdmin({ settings, events, current, simulated, simulatedLocal, includeDrafts, nowLocal, previews, year, calendar, overlaps, media, home = null }) {
  const router = useRouter()
  const { run, pending } = useAction()
  const { ask, dialog } = useConfirm()
  const [mode, setMode] = useState(settings.mode)
  const [timezone, setTimezone] = useState(settings.timezone)
  const [override, setOverride] = useState({ theme: settings.overrideTheme ?? "normal", eventId: settings.overrideEventId ?? "", until: settings.overrideUntilLocal })
  const [simulation, setSimulation] = useState(simulatedLocal || nowLocal)
  const [drafts, setDrafts] = useState(includeDrafts)
  const [editing, setEditing] = useState(null)
  const [locale, setLocale] = useState("fr")

  const go = (params) => {
    const search = new URLSearchParams({ ...(simulatedLocal ? { at: simulatedLocal } : {}), ...(includeDrafts ? { drafts: "1" } : {}), year: String(year), ...params })
    for (const [key, value] of [...search.entries()]) if (!value) search.delete(key)
    router.push(`/admin/apparence?${search.toString()}`, { scroll: false })
  }

  const yearStart = Date.UTC(year, 0, 1)
  const yearSpan = Date.UTC(year + 1, 0, 1) - yearStart
  const position = (instant) => Math.min(100, Math.max(0, ((instant - yearStart) / yearSpan) * 100))

  /** Local date-time to simulate an event: noon of the first day of its next period (or the first one). */
  const previewAt = (event) => {
    const spans = calendar.find((item) => item.id === event.id)?.spans ?? []
    const span = spans.find((item) => item.end > Date.now()) ?? spans[0]
    return span?.from ? `${String(span.from).slice(0, 10)}T12:00` : null
  }
  const preview = (event) => {
    const at = previewAt(event)
    if (!at) return
    setSimulation(at)
    setDrafts(event.status !== "active" || drafts)
    go({ at, drafts: event.status !== "active" || drafts ? "1" : "" })
    document.getElementById("appearance-simulation")?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }

  return (
    <div className="space-y-6">
      {/* 1. Current decision, mode and override */}
      <Card>
        <CardHeader title="Thème actif" description={`Fuseau du site : ${settings.timezone}. Début inclus, fin exclue. Le fuseau ou la position du visiteur ne sont jamais utilisés.`} />
        <div className="grid gap-6 px-5 py-5 sm:px-6 lg:grid-cols-[1.2fr_1fr]">
          <DecisionSummary decision={current} timezone={settings.timezone} title="En ce moment sur le site" />
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault()
              run(() => saveAppearanceSettingsAction({ mode, timezone }), { success: "Réglages enregistrés." })
            }}
          >
            <Select name="mode" label="Mode" value={mode} onChange={(e) => setMode(e.target.value)} options={Object.entries(MODES).map(([value, label]) => ({ value, label }))} description="« Désactivé » affiche toujours le thème normal." />
            <TextInput name="timezone" label="Fuseau horaire du calendrier" value={timezone} onChange={(e) => setTimezone(e.target.value)} description="Identifiant IANA, par exemple Africa/Abidjan." />
            <Button type="submit" size="sm" disabled={pending}>
              Enregistrer le mode
            </Button>
          </form>
        </div>
        <div className="border-t border-gray-100 px-5 py-5 sm:px-6">
          <p className="mb-3 text-sm font-semibold text-navy">Dérogation manuelle</p>
          <div className="grid items-end gap-3 md:grid-cols-4">
            <Select name="overrideTheme" label="Thème imposé" value={override.theme} onChange={(e) => setOverride({ ...override, theme: e.target.value })} options={Object.entries(THEMES).map(([value, item]) => ({ value, label: item.label }))} />
            <Select name="overrideEvent" label="Réglages d'un événement" value={override.eventId} onChange={(e) => setOverride({ ...override, eventId: e.target.value })} options={[{ value: "", label: "Par défaut" }, ...events.map((item) => ({ value: item.id, label: item.title }))]} />
            <TextInput name="overrideUntil" type="datetime-local" label={`Expire le (${settings.timezone})`} optional value={override.until} onChange={(e) => setOverride({ ...override, until: e.target.value })} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={pending} onClick={() => run(() => setAppearanceOverrideAction({ theme: override.theme, eventId: override.eventId || null, until: override.until || null }), { success: "Dérogation appliquée." })}>
                Appliquer
              </Button>
              <Button size="sm" variant="secondary" disabled={pending} onClick={() => run(() => setAppearanceOverrideAction({ theme: "normal", until: override.until || null }), { success: "Thème normal imposé." })}>
                Thème normal
              </Button>
            </div>
          </div>
          {settings.mode === "manual" && (
            <Button className="mt-3" size="sm" variant="ghost" disabled={pending} onClick={() => run(() => clearAppearanceOverrideAction(), { success: "Retour au calendrier." })}>
              Revenir au calendrier automatique
            </Button>
          )}
        </div>
      </Card>

      {/* 2. Simulation at a date + previews */}
      <Card id="appearance-simulation" className="scroll-mt-20">
        <CardHeader title="Simulation et aperçu" description="Choisissez une date et une heure : l'aperçu montre le thème qui serait affiché. Rien n'est modifié sur le site public." />
        <div className="space-y-5 px-5 py-5 sm:px-6">
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              go({ at: simulation, drafts: drafts ? "1" : "" })
            }}
          >
            <TextInput name="simulation" type="datetime-local" label={`Date simulée (${settings.timezone})`} value={simulation} onChange={(e) => setSimulation(e.target.value)} />
            <label className="flex min-h-11 items-center gap-2 text-sm text-navy/80">
              <input type="checkbox" className="h-5 w-5 accent-accent" checked={drafts} onChange={(e) => setDrafts(e.target.checked)} />
              Inclure les brouillons
            </label>
            <Button type="submit" size="sm">
              Simuler
            </Button>
            {simulatedLocal && (
              <Button size="sm" variant="ghost" onClick={() => go({ at: "" })}>
                Revenir à maintenant
              </Button>
            )}
            <Select name="previewLocale" label="Langue" value={locale} onChange={(e) => setLocale(e.target.value)} options={[{ value: "fr", label: "Français" }, { value: "en", label: "English" }]} />
          </form>
          {simulated && (
            <>
              <DecisionSummary decision={simulated} timezone={settings.timezone} title={`Le ${simulatedLocal.replace("T", " à ")}${includeDrafts ? " (brouillons inclus)" : ""}`} />
              {simulated.candidates.length > 1 && (
                <ol className="list-decimal space-y-0.5 pl-5 text-sm text-navy/70">
                  {simulated.candidates.map((candidate) => (
                    <li key={candidate.eventId}>
                      {candidate.title} — priorité {candidate.priority}
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
          <div className="grid gap-4 md:grid-cols-[1fr_auto]">
            <AppearancePreview key={`d-${locale}-${simulatedLocal}`} view={previews[locale]} device="desktop" locale={locale} home={home} />
            <AppearancePreview key={`m-${locale}-${simulatedLocal}`} view={previews[locale]} device="mobile" locale={locale} home={home} />
          </div>
        </div>
      </Card>

      {/* 3. Annual calendar */}
      <Card>
        <CardHeader
          title={`Calendrier ${year}`}
          description="Périodes de chaque événement. Les brouillons sont en pointillés et ne s'appliquent pas."
          actions={
            <>
              <Button size="sm" variant="secondary" onClick={() => go({ year: String(year - 1) })} aria-label={`Année précédente (${year - 1})`}>
                <ChevronLeft size={16} aria-hidden="true" />
                {year - 1}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => go({ year: String(year + 1) })} aria-label={`Année suivante (${year + 1})`}>
                {year + 1}
                <ChevronRight size={16} aria-hidden="true" />
              </Button>
            </>
          }
        />
        {/* Scrollable on phones: focusable so the keyboard can scroll it too (WCAG 2.1.1). */}
        <div className="overflow-x-auto px-5 py-5 focus-visible:outline-2 focus-visible:outline-accent sm:px-6" tabIndex={0} role="region" aria-label={`Calendrier ${year}, défilable horizontalement`}>
          <div className="min-w-[640px]">
            <div className="ml-40 grid grid-cols-12 text-[11px] text-navy/65" aria-hidden="true">
              {MONTHS.map((month) => (
                <span key={month} className="border-l border-gray-100 pl-1">
                  {month}
                </span>
              ))}
            </div>
            <ul className="mt-2 space-y-2">
              {events.map((event) => {
                const spans = calendar.find((item) => item.id === event.id)?.spans ?? []
                return (
                  <li key={event.id} className="flex items-center gap-3">
                    <span className="w-37 shrink-0 truncate text-sm text-navy">{event.title}</span>
                    <div className="relative h-5 flex-1 rounded bg-gray-50">
                      {spans.map((span) => (
                        <span
                          key={span.start}
                          title={`${event.title} : du ${span.from} au ${span.to} (exclu)`}
                          className={cx("absolute inset-y-0.5 rounded", BAR_COLORS[event.theme] ?? "bg-blue-500", event.status !== "active" && "opacity-40 outline-1 outline-dashed outline-navy/40")}
                          style={{ left: `${position(span.start)}%`, width: `${Math.max(0.6, position(span.end) - position(span.start))}%` }}
                        />
                      ))}
                      <span className="sr-only">{spans.map((span) => `du ${span.from} au ${span.to} exclu`).join(", ") || "aucune période cette année"}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
          {overlaps.length > 0 && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <p className="flex items-center gap-1.5 font-medium">
                <AlertTriangle size={14} aria-hidden="true" />
                Chevauchements entre événements actifs
              </p>
              <ul className="mt-1 list-disc pl-5">
                {overlaps.map((overlap) => (
                  <li key={`${overlap.winner}-${overlap.loser}-${overlap.start}`}>
                    Du {overlap.from} au {overlap.to} (exclu) : <strong>{overlap.winnerTitle}</strong> l&apos;emporte sur {overlap.loserTitle}
                    {overlap.samePriority ? " (même priorité : la période la plus courte gagne)" : ""}.
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Card>

      {/* 4. Events */}
      <Card>
        <CardHeader
          title="Événements"
          description="Créez, dupliquez, activez ou désactivez des périodes. Changer une date ou un message ne nécessite aucun redéploiement."
          actions={
            !editing && (
              <Button size="sm" onClick={() => setEditing("new")}>
                <Plus size={15} aria-hidden="true" />
                Nouvel événement
              </Button>
            )
          }
        />
        {editing && (
          <div className="border-b border-gray-100 px-5 py-5 sm:px-6">
            <EventEditor
              key={editing === "new" ? "new" : editing.id}
              event={editing === "new" ? null : editing}
              media={media}
              home={home}
              timezone={settings.timezone}
              onClose={() => setEditing(null)}
              onSaved={() => {
                setEditing(null)
                router.refresh()
              }}
            />
          </div>
        )}
        <ul className="divide-y divide-gray-100">
          {events.length === 0 && <li className="px-5 py-6 text-sm text-navy/70 sm:px-6">Aucun événement : le thème normal s&apos;applique toute l&apos;année.</li>}
          {events.map((event) => {
            const active = event.status === "active"
            return (
              <li key={event.id} className="px-5 py-4 sm:px-6">
                {/* Vertical card: title and status, readable facts, then actions on their own row. */}
                <div className="flex gap-3">
                  <span aria-hidden="true" className={cx("w-1 shrink-0 rounded-full", BAR_COLORS[event.theme] ?? "bg-blue-500", !active && "opacity-40")} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h3 className="font-heading text-[15px] font-semibold text-navy">{event.title}</h3>
                      <Badge tone={active ? "success" : "neutral"} dot>
                        {active ? "Actif" : "Brouillon"}
                      </Badge>
                      {current.eventId === event.id && <Badge tone="accent">Affiché en ce moment</Badge>}
                    </div>
                    <dl className="mt-2 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
                      <dt className="text-navy/65">Thème</dt>
                      <dd className="text-navy">{themeLabel(event.theme)}</dd>
                      <dt className="text-navy/65">Période</dt>
                      <dd className="text-navy">{event.ruleText}</dd>
                      <dt className="text-navy/65">Priorité</dt>
                      <dd className="text-navy tabular-nums">{event.priority}</dd>
                    </dl>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant={active ? "secondary" : "primary"}
                        disabled={pending}
                        onClick={() => run(() => setAppearanceEventStatusAction(event.id, active ? "draft" : "active"), { success: active ? "Événement désactivé." : "Événement activé." })}
                      >
                        {active ? "Désactiver" : "Activer"}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setEditing(event)} aria-label={`Modifier ${event.title}`}>
                        <Pencil size={15} aria-hidden="true" />
                        Modifier
                      </Button>
                      <DropdownMenu
                        label={`Plus d'actions pour ${event.title}`}
                        items={[
                          previewAt(event) && { key: "preview", label: "Prévisualiser", icon: Eye, onSelect: () => preview(event) },
                          { key: "duplicate", label: "Dupliquer en brouillon", icon: Copy, onSelect: () => run(() => duplicateAppearanceEventAction(event.id), { success: "Copie créée en brouillon." }) },
                          { key: "sep", separator: true },
                          {
                            key: "delete",
                            label: "Supprimer",
                            icon: Trash2,
                            danger: true,
                            onSelect: () =>
                              ask({
                                title: `Supprimer « ${event.title} » ?`,
                                description: "L'événement et sa période sont supprimés. Le thème normal reprend si aucun autre événement ne s'applique.",
                                onConfirm: () => run(() => deleteAppearanceEventAction(event.id), { success: "Événement supprimé." }),
                              }),
                          },
                        ]}
                      />
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </Card>
      {dialog}
    </div>
  )
}
