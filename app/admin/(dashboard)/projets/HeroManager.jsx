"use client"

import { useState } from "react"
import { ArrowDown, ArrowUp, ExternalLink, ImageOff, X } from "lucide-react"
import { Badge, Button, ButtonLink, Card, CardHeader, IconButton, cx, inputBase } from "../../_ui/primitives"
import { useAction } from "../../_ui/overlays"
import { setHeroProjectsAction } from "@/features/github/actions"
import { HERO_SLOTS } from "@/features/projects/domain/presentation"

/**
 * Hero of the home page: three slots, editable without code. Empty slots (or
 * unpublished projects) fall back to the featured projects in admin order.
 */
export default function HeroManager({ projects, initial }) {
  const [slots, setSlots] = useState(() => HERO_SLOTS.map((_, index) => initial[index] ?? ""))
  const { run, pending } = useAction()
  const byId = Object.fromEntries(projects.map((project) => [project.id, project]))
  const dirty = slots.join("|") !== HERO_SLOTS.map((_, index) => initial[index] ?? "").join("|")

  const move = (index, delta) =>
    setSlots((current) => {
      const next = [...current]
      ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
      return next
    })
  const set = (index, value) =>
    setSlots((current) => current.map((id, i) => (i === index ? value : id === value && value ? "" : id)))

  const chosen = slots.filter(Boolean)
  const unpublished = chosen.filter((id) => byId[id]?.status !== "published")

  return (
    <Card aria-labelledby="hero-title">
      <CardHeader
        id="hero-title"
        title="Projets du hero (accueil)"
        description="Choisissez et ordonnez les trois projets de la composition d'accueil. Les emplacements vides sont complétés par vos projets mis en avant."
        actions={
          <ButtonLink href="/" external variant="ghost" size="sm">
            <ExternalLink size={15} aria-hidden="true" />
            Voir l&apos;accueil
          </ButtonLink>
        }
      />
      <ol className="divide-y divide-gray-100">
        {HERO_SLOTS.map((slot, index) => {
          const project = byId[slots[index]]
          return (
            <li key={slot.rank} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
              <div className="flex items-center gap-3 sm:w-56">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/10 font-heading text-sm font-bold text-accent">{slot.rank}</span>
                <span>
                  <span className="block text-sm font-medium text-navy">{slot.label}</span>
                  <span className="block text-xs text-navy/65">{slot.hint}</span>
                </span>
              </div>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-12 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-gray-50">
                  {project?.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={project.cover} alt="" className="h-full w-full object-cover object-top" />
                  ) : (
                    <ImageOff size={16} aria-hidden="true" className="text-navy/30" />
                  )}
                </span>
                <label htmlFor={`hero-slot-${slot.rank}`} className="sr-only">
                  {slot.label}
                </label>
                <select id={`hero-slot-${slot.rank}`} value={slots[index]} onChange={(event) => set(index, event.target.value)} className={cx(inputBase, "h-10 py-2 text-base sm:text-sm")}>
                  <option value="">— Automatique (projet mis en avant) —</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                      {p.status !== "published" ? " (non publié)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-0.5">
                <IconButton icon={ArrowUp} label={`Monter ${slot.label}`} disabled={index === 0} onClick={() => move(index, -1)} />
                <IconButton icon={ArrowDown} label={`Descendre ${slot.label}`} disabled={index === HERO_SLOTS.length - 1} onClick={() => move(index, 1)} />
                <IconButton icon={X} label={`Vider ${slot.label}`} disabled={!slots[index]} onClick={() => set(index, "")} />
              </div>
            </li>
          )
        })}
      </ol>
      <div className="flex flex-wrap items-center gap-3 border-t border-gray-100 px-5 py-4 sm:px-6">
        {unpublished.length > 0 && (
          <Badge tone="warning">{unpublished.length} projet{unpublished.length > 1 ? "s" : ""} non publié{unpublished.length > 1 ? "s" : ""} : remplacé{unpublished.length > 1 ? "s" : ""} automatiquement en ligne</Badge>
        )}
        {chosen.some((id) => !byId[id]?.cover) && <span className="text-xs text-navy/65">Sans capture, une maquette abstraite est affichée.</span>}
        <Button className="ml-auto" disabled={!dirty} pending={pending} pendingLabel="Enregistrement…" onClick={() => run(() => setHeroProjectsAction(chosen), { success: "Hero mis à jour : visible immédiatement sur l'accueil." })}>
          Enregistrer le hero
        </Button>
      </div>
    </Card>
  )
}
