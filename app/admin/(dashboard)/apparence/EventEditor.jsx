"use client"

/**
 * Event form: data only (registry options), validated again on the server.
 * The live preview uses the same presentation function as the public site.
 */
import { useMemo, useState } from "react"
import toast from "react-hot-toast"
import { Button, Select, TextInput } from "../../_ui/primitives"
import { saveAppearanceEventAction } from "@/features/appearance/actions"
import { RULE_KINDS } from "../../../../features/appearance/domain/calendar.js"
import { BADGES, ENGINES, INTENSITIES, PALETTES, SCOPES, THEMES, presentTheme } from "../../../../features/appearance/domain/themes.js"
import AppearancePreview from "./AppearancePreview"

const blankRule = (kind) =>
  ({
    range: { kind: "range", start: "", end: "" },
    annual: { kind: "annual", start: "12-20", end: "01-03" },
    easter: { kind: "easter", startOffset: -2, endOffset: 2, adjustments: {} },
    dates: { kind: "dates", ranges: [{ start: "", end: "" }] },
  })[kind]

function initialState(event) {
  return {
    slug: event?.slug ?? "",
    title: event?.title ?? "",
    status: event?.status ?? "draft",
    theme: event?.theme ?? "custom",
    priority: event?.priority ?? 0,
    rule: event?.rule ?? blankRule("range"),
    timezone: event?.timezone ?? "",
    messageFr: event?.messageFr ?? "",
    messageEn: event?.messageEn ?? "",
    palette: event?.options?.palette ?? "",
    engine: event?.options?.engine ?? "",
    badge: event?.options?.badge ?? "",
    intensity: event?.intensity ?? "normal",
    scope: { banner: true, logo: true, particles: true, pattern: true, edition: true, ...(event?.scope ?? {}) },
    illustration: event?.media?.illustration ?? "",
  }
}

const slugify = (value) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)

export default function EventEditor({ event, media, timezone, onClose, onSaved, home = null }) {
  const [state, setState] = useState(() => initialState(event))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const theme = THEMES[state.theme] ?? THEMES.custom
  const set = (patch) => setState((current) => ({ ...current, ...patch }))
  const setRule = (patch) => setState((current) => ({ ...current, rule: { ...current.rule, ...patch } }))

  const preview = useMemo(
    () => ({
      ...presentTheme(state.theme, { options: { palette: state.palette, engine: state.engine, badge: state.badge }, intensity: state.intensity, scope: state.scope, messageFr: state.messageFr, messageEn: state.messageEn }, "fr"),
      illustration: state.illustration || null,
      // Year shown by the New Year edition in this preview: the coming one from July on.
      editionYear: new Date().getMonth() >= 6 ? new Date().getFullYear() + 1 : new Date().getFullYear(),
      eventSlug: state.slug,
      nextTransition: null,
      serverNow: 0,
    }),
    [state]
  )

  const submit = async (event_) => {
    event_.preventDefault()
    setSaving(true)
    try {
      const payload = { ...state, palette: state.palette || undefined, engine: state.engine || undefined, badge: state.badge || undefined }
      const result = await saveAppearanceEventAction(event?.id ?? null, payload)
      if (result?.error) {
        setErrors(result.fieldErrors ?? { form: result.error })
        toast.error(result.error)
        return
      }
      toast.success(event ? "Événement enregistré." : "Événement créé.")
      onSaved?.()
    } finally {
      setSaving(false)
    }
  }

  const option = (map, allowed) => [{ value: "", label: "Par défaut du thème" }, ...allowed.map((key) => ({ value: key, label: map[key].label }))]

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="grid gap-4 md:grid-cols-2">
        <TextInput
          name="title"
          label="Titre"
          required
          value={state.title}
          error={errors.title}
          onChange={(e) => set({ title: e.target.value, ...(event ? {} : { slug: slugify(e.target.value) }) })}
        />
        <TextInput name="slug" label="Identifiant stable" description="Sert au départage des égalités." required value={state.slug} error={errors.slug} onChange={(e) => set({ slug: slugify(e.target.value) })} />
        <Select name="theme" label="Thème du registre" value={state.theme} onChange={(e) => set({ theme: e.target.value, palette: "", engine: "", badge: "" })} options={Object.entries(THEMES).filter(([key]) => key !== "normal").map(([key, value]) => ({ value: key, label: value.label }))} description={theme.description} />
        <div className="grid grid-cols-2 gap-4">
          <TextInput name="priority" type="number" min={-100} max={100} label="Priorité" description="La plus haute l'emporte." value={state.priority} error={errors.priority} onChange={(e) => set({ priority: Number(e.target.value) })} />
          <Select name="status" label="État" value={state.status} onChange={(e) => set({ status: e.target.value })} options={[{ value: "draft", label: "Brouillon" }, { value: "active", label: "Actif" }]} />
        </div>
      </div>

      <fieldset className="space-y-3 rounded-lg border border-gray-200 p-4">
        <legend className="px-1 text-sm font-semibold text-navy">Période</legend>
        <Select name="ruleKind" label="Règle de calendrier" value={state.rule.kind} onChange={(e) => set({ rule: blankRule(e.target.value) })} options={Object.entries(RULE_KINDS).map(([value, label]) => ({ value, label }))} error={errors.rule} />
        {state.rule.kind === "range" && (
          <div className="grid gap-4 md:grid-cols-2">
            <TextInput name="ruleStart" type="datetime-local" label="Début (inclus)" value={state.rule.start} onChange={(e) => setRule({ start: e.target.value })} />
            <TextInput name="ruleEnd" type="datetime-local" label="Fin (exclue)" value={state.rule.end} onChange={(e) => setRule({ end: e.target.value })} />
          </div>
        )}
        {state.rule.kind === "annual" && (
          <div className="grid gap-4 md:grid-cols-2">
            <TextInput name="ruleStart" label="Début chaque année (MM-JJ, inclus)" placeholder="12-20" value={state.rule.start} onChange={(e) => setRule({ start: e.target.value })} />
            <TextInput name="ruleEnd" label="Fin (MM-JJ, exclue)" description="Une fin avant le début traverse le 31 décembre." placeholder="01-03" value={state.rule.end} onChange={(e) => setRule({ end: e.target.value })} />
          </div>
        )}
        {state.rule.kind === "easter" && (
          <div className="space-y-3">
            <div className="grid gap-4 md:grid-cols-2">
              <TextInput name="startOffset" type="number" label="Début : jours par rapport au dimanche de Pâques" value={state.rule.startOffset} onChange={(e) => setRule({ startOffset: Number(e.target.value) })} />
              <TextInput name="endOffset" type="number" label="Fin exclue : jours par rapport au dimanche" description="2 = jusqu'au lundi de Pâques inclus." value={state.rule.endOffset} onChange={(e) => setRule({ endOffset: Number(e.target.value) })} />
            </div>
            <TextInput
              name="adjustments"
              label="Ajustements éditoriaux (facultatif)"
              description="Dimanche retenu pour une année précise, ex. 2028-04-16 ; séparez par des virgules."
              value={Object.values(state.rule.adjustments ?? {}).join(", ")}
              onChange={(e) =>
                setRule({
                  adjustments: Object.fromEntries(
                    e.target.value
                      .split(",")
                      .map((item) => item.trim())
                      .filter(Boolean)
                      .map((date) => [date.slice(0, 4), date])
                  ),
                })
              }
            />
          </div>
        )}
        {state.rule.kind === "dates" && (
          <div className="space-y-2">
            {state.rule.ranges.map((range, index) => (
              <div key={index} className="grid items-end gap-3 md:grid-cols-[1fr_1fr_auto]">
                <TextInput name={`rangeStart${index}`} type="date" label="Du (inclus)" value={range.start} onChange={(e) => setRule({ ranges: state.rule.ranges.map((item, i) => (i === index ? { ...item, start: e.target.value } : item)) })} />
                <TextInput name={`rangeEnd${index}`} type="date" label="Au (exclu)" value={range.end} onChange={(e) => setRule({ ranges: state.rule.ranges.map((item, i) => (i === index ? { ...item, end: e.target.value } : item)) })} />
                <Button variant="ghost" size="sm" onClick={() => setRule({ ranges: state.rule.ranges.filter((_, i) => i !== index) })} disabled={state.rule.ranges.length === 1}>
                  Retirer
                </Button>
              </div>
            ))}
            <Button variant="secondary" size="sm" onClick={() => setRule({ ranges: [...state.rule.ranges, { start: "", end: "" }] })}>
              Ajouter une période validée
            </Button>
          </div>
        )}
        <TextInput name="timezone" label="Fuseau de l'événement" optional description={`Vide = fuseau du site (${timezone}).`} placeholder={timezone} value={state.timezone} error={errors.timezone} onChange={(e) => set({ timezone: e.target.value })} />
      </fieldset>

      <fieldset className="space-y-3 rounded-lg border border-gray-200 p-4">
        <legend className="px-1 text-sm font-semibold text-navy">Message et décor</legend>
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput name="messageFr" label="Message (FR)" optional maxLength={140} placeholder={theme.message.fr} value={state.messageFr} error={errors.messageFr} onChange={(e) => set({ messageFr: e.target.value })} />
          <TextInput name="messageEn" label="Message (EN)" optional maxLength={140} placeholder={theme.message.en} value={state.messageEn} error={errors.messageEn} onChange={(e) => set({ messageEn: e.target.value })} />
          <Select name="palette" label="Palette d'accent" value={state.palette} onChange={(e) => set({ palette: e.target.value })} options={option(PALETTES, theme.palettes)} />
          <Select name="engine" label="Décor animé" value={state.engine} onChange={(e) => set({ engine: e.target.value })} options={option(ENGINES, theme.engines)} />
          <Select name="badge" label="Badge du logo" value={state.badge} onChange={(e) => set({ badge: e.target.value })} options={option(BADGES, theme.badges)} />
          <Select name="intensity" label="Intensité" value={state.intensity} onChange={(e) => set({ intensity: e.target.value })} options={Object.entries(INTENSITIES).map(([value, item]) => ({ value, label: item.label }))} />
          <Select
            name="illustration"
            label="Illustration du message (médiathèque)"
            value={state.illustration}
            error={errors.illustration}
            onChange={(e) => set({ illustration: e.target.value })}
            options={[{ value: "", label: "Aucune" }, ...media.map((item) => ({ value: item.url, label: item.alt || item.url.split("/").pop() }))]}
          />
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2" role="group" aria-label="Périmètre des décors">
          {Object.entries(SCOPES).map(([zone, label]) => (
            <label key={zone} className="flex items-center gap-2 text-sm text-navy/80">
              <input type="checkbox" className="h-4 w-4 accent-accent" checked={state.scope[zone] !== false} onChange={(e) => set({ scope: { ...state.scope, [zone]: e.target.checked } })} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <p className="mb-2 text-sm font-semibold text-navy">Aperçu</p>
        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
          <AppearancePreview view={preview} device="desktop" home={home} />
          <AppearancePreview view={preview} device="mobile" home={home} />
        </div>
      </div>

      {errors.form && <p role="alert" className="text-sm text-red-700">{errors.form}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" pending={saving} pendingLabel="Enregistrement…">
          {event ? "Enregistrer" : "Créer l'événement"}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Annuler
        </Button>
      </div>
    </form>
  )
}
