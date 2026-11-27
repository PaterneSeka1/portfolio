"use client"

import "./lab.css"
import { useEffect, useMemo, useRef, useState } from "react"
import { Check, Copy, Pause, Play, RotateCcw, Search } from "lucide-react"
import MotionPreferences from "../../_components/motion/core/MotionPreferences"
import { motionProfiles } from "../../_components/motion/core/motion.config"
import { durations, distances } from "../../_components/motion/core/motion.tokens"
import { profileCssVars } from "../../_components/motion/core/motion.utils"
import { installPlan, motionRegistry, registryByCategory, searchRegistry } from "../../_components/motion/registry/motion.registry"
import { DEMOS } from "./demos"
import { LabScope, applyReducedPreview, measureAnimations, scopeQuality, useDeviceSignals } from "./LabScope"

const KIT_IMPORT = "@/app/_components/motion"
const WIDTHS = [320, 390, 768, null]

/** Catalogue = registry entries that have a demo definition (all of them, see tests). */
const ENTRIES = motionRegistry.filter((entry) => DEMOS[entry.id])
const DEMO_COUNT = ENTRIES.filter((entry) => !DEMOS[entry.id].documentation).length
const CATEGORY_COUNT = registryByCategory(ENTRIES).length

/** Extra named imports a usage example needs besides the default export. */
const EXTRA_IMPORTS = {
  "scroll-sequence": `import { seq } from "${KIT_IMPORT}/scenes/sequence"`,
  "page-transition": `import { SharedElement } from "${KIT_IMPORT}/transitions/PageTransition"`,
  "smooth-scroll": `import MotionProvider from "${KIT_IMPORT}/core/MotionProvider"`,
}

function importLines(entry) {
  const lines = []
  if (entry.id === "velocity-skew") lines.push(`import { trackVelocity } from "${KIT_IMPORT}/core/motion.velocity"`)
  else if (entry.kind !== "css" && entry.exportName && entry.files[0]) {
    lines.push(`import ${entry.exportName} from "${KIT_IMPORT}/${entry.files[0].replace(/\.(tsx?|jsx?)$/, "")}"`)
  }
  if (EXTRA_IMPORTS[entry.id]) lines.push(EXTRA_IMPORTS[entry.id])
  lines.push(`/* Styles : ${entry.styles.length ? entry.styles.map((file) => `motion/${file}`).join(", ") : "aucun"} (ou motion/styles/index.css) */`)
  return lines.join("\n")
}

/**
 * Profile factors are applied inline (profileCssVars) on every preview: the
 * cinematic profile has no CSS rule of its own (it is the :root default), so
 * relying on data-motion-profile alone would inherit the page's showcase factors.
 *
 * Comparator variants (§59). "initial" reproduces the portfolio before the
 * redesign (520 ms, 14 px) through CSS scale factors; "mobile" simulates a
 * 390 px viewport for the quality tier; "reduced" uses the reduced profile
 * (CSS factors at 0) and a reduced JS context.
 */
const COMPARE = [
  { id: "initial", label: "Existante (portfolio initial)", profile: "cinematic", vars: { "--pm-scale-duration": 520 / durations.section, "--pm-scale-distance": 14 / distances.md, "--pm-scale-stagger": 70 / 90 } },
  { id: "cinematic", label: "Améliorée V1 (cinematic)", profile: "cinematic" },
  { id: "showcase", label: "Showcase (V2)", profile: "showcase" },
  { id: "professional", label: "Légère (professional)", profile: "professional" },
  { id: "mobile", label: "Mobile 390 px (showcase)", profile: "showcase", width: 390 },
  { id: "reduced", label: "Reduced", profile: "reduced", reduced: true },
]

function factor(variant, key) {
  if (variant.id === "initial") return key === "duration" ? 520 / durations.section : 14 / distances.md
  return motionProfiles[variant.profile][key]
}

function Control({ name, def, value, onChange }) {
  const id = `lab-${name}`
  const labelClass = "grid gap-1.5 text-xs text-white/70"
  const input = "min-h-10 rounded-control border border-white/15 bg-ink px-3 text-sm text-white"
  if (def.type === "select") {
    return (
      <label htmlFor={id} className={labelClass}>
        {def.label}
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={input} data-control={name}>
          {def.options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
    )
  }
  if (def.type === "checkbox") {
    return (
      <label className="flex min-h-10 items-center gap-2 text-xs text-white/70">
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} data-control={name} />
        {def.label}
      </label>
    )
  }
  if (def.type === "color") {
    return (
      <label htmlFor={id} className="flex min-h-10 items-center justify-between gap-2 text-xs text-white/70">
        {def.label}
        <span className="flex items-center gap-2">
          <output className="font-mono text-white">{value}</output>
          <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-10 rounded border border-white/15 bg-transparent" data-control={name} />
        </span>
      </label>
    )
  }
  if (def.type === "text") {
    return (
      <label htmlFor={id} className={labelClass}>
        {def.label}
        <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} className={input} data-control={name} />
      </label>
    )
  }
  return (
    <label htmlFor={id} className={labelClass}>
      <span className="flex justify-between">
        {def.label} <output className="font-mono text-white">{value}</output>
      </span>
      <input id={id} type="range" min={def.min} max={def.max} step={def.step} value={value} onChange={(e) => onChange(Number(e.target.value))} data-control={name} />
    </label>
  )
}

function CompareCell({ variant, demo, params, replay, paused, signals }) {
  const ref = useRef(null)
  const [measure, setMeasure] = useState(null)
  const quality = scopeQuality(signals, variant.profile, variant.reduced, variant.width, null)
  const caps = Object.entries(motionProfiles[variant.profile].capabilities)
    .filter(([, on]) => on)
    .map(([name]) => name)

  useEffect(() => {
    const timer = window.setTimeout(() => setMeasure(measureAnimations(ref.current)), 450)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <figure className="overflow-hidden rounded-panel border border-line bg-ink">
      <figcaption className="grid gap-1 border-b border-line px-4 py-2 text-xs text-white/60">
        <span className="font-semibold text-white">{variant.label}</span>
        <span>
          section {Math.round(durations.section * factor(variant, "duration"))} ms · distance {Math.round(distances.md * factor(variant, "distance"))} px · palier {quality?.quality ?? "—"} · capacités : {caps.join(", ") || "aucune"}
        </span>
        <span data-testid={`measure-${variant.id}`}>
          Mesuré (Web Animations à +450 ms) :{" "}
          {measure ? (measure.count ? `${measure.count} animation(s), fin max. ${measure.end} ms${measure.loops ? `, ${measure.loops} boucle(s)` : ""}` : "aucune animation Web (JS/rAF, ou interaction requise)") : "…"}
        </span>
      </figcaption>
      <LabScope profile={variant.profile} reduced={variant.reduced} width={variant.width} signals={signals}>
        <div
          ref={ref}
          data-motion-profile={variant.profile}
          data-paused={paused ? "" : undefined}
          className="lab-preview mlab-preview mx-auto p-5"
          style={{ ...profileCssVars(motionProfiles[variant.profile]), ...variant.vars, maxWidth: variant.width ? `${variant.width}px` : undefined }}
        >
          {demo.render(params, { replay })}
        </div>
      </LabScope>
    </figure>
  )
}

export default function MotionLab() {
  const [query, setQuery] = useState("")
  const [activeId, setActiveId] = useState(ENTRIES[0].id)
  const [paramsById, setParamsById] = useState({})
  const [replay, setReplay] = useState(0)
  const [paused, setPaused] = useState(false)
  const [profile, setProfile] = useState("showcase")
  const [width, setWidth] = useState(null)
  const [tab, setTab] = useState("preview")
  const [copied, setCopied] = useState(false)
  const [reducedPreview, setReducedPreview] = useState(false)
  const saved = useRef({})
  const previewRef = useRef(null)
  const signals = useDeviceSignals()

  // Deep link (#id) and restore the real motion attributes when leaving the lab.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (DEMOS[id]) setActiveId(id)
    const state = saved.current
    return () => applyReducedPreview(false, state)
  }, [])

  const filtered = useMemo(() => searchRegistry(query, ENTRIES), [query])
  const groups = useMemo(() => registryByCategory(filtered), [filtered])
  const entry = ENTRIES.find((item) => item.id === activeId) ?? ENTRIES[0]
  const demo = DEMOS[entry.id]
  const params = { ...demo.defaults, ...paramsById[entry.id] }
  const fullCode = `${importLines(entry)}\n\n${demo.code(params)}`
  const plan = installPlan(entry)
  const comparable = demo.scope !== "page"

  const select = (id) => {
    setActiveId(id)
    setReplay((n) => n + 1)
    setPaused(false)
    window.history.replaceState(null, "", `#${id}`)
  }
  const setParam = (name, value) => {
    setParamsById((all) => ({ ...all, [entry.id]: { ...all[entry.id], [name]: value } }))
    setReplay((n) => n + 1)
  }
  const reset = () => {
    setParamsById((all) => ({ ...all, [entry.id]: {} }))
    setPaused(false)
    setReplay((n) => n + 1)
  }
  const togglePause = () => {
    const next = !paused
    setPaused(next)
    // CSS animations / transitions / WAAPI of the preview (rAF and GSAP demos have their own controls).
    for (const animation of previewRef.current?.getAnimations?.({ subtree: true }) ?? []) {
      if (next) animation.pause()
      else animation.play()
    }
  }
  const toggleReduced = () => {
    const next = !reducedPreview
    // Synchronously, before the remounted demos run their effects.
    applyReducedPreview(next, saved.current)
    setReducedPreview(next)
    setReplay((n) => n + 1)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const box = "rounded-card border border-line bg-surface/70 p-5 text-sm text-white/80"
  const pill = (on) => `min-h-9 rounded-full border px-3 text-xs ${on ? "border-accent-light text-white" : "border-white/15 text-white/60"}`

  return (
    <div id="lab" className="mx-auto max-w-360 px-4 pt-8 pb-20 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-accent-light uppercase">Paterne Motion Kit · V2</p>
          <h1 className="mt-2 font-heading text-4xl font-bold tracking-tight text-white">Motion Lab</h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">
            Catalogue généré depuis le registre :{" "}
            <strong className="text-white" data-testid="demo-count">
              {DEMO_COUNT}
            </strong>{" "}
            démos, {ENTRIES.length} entrées, {CATEGORY_COUNT} catégories. Laboratoire interne, inaccessible en production sans activation explicite et session administrateur.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <label className="relative grid gap-1.5 text-xs text-white/70">
            Recherche
            <Search size={15} aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 text-white/40" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder="gsap, texte, 3D…" className="min-h-10 rounded-control border border-white/15 bg-ink pr-3 pl-9 text-sm text-white" data-testid="lab-search" />
          </label>
          <label className="grid gap-1.5 text-xs text-white/70">
            Profil de l&apos;aperçu
            <select
              value={profile}
              onChange={(e) => {
                setProfile(e.target.value)
                setReplay((n) => n + 1)
              }}
              className="min-h-10 rounded-control border border-white/15 bg-ink px-3 text-sm text-white"
              data-testid="profile"
            >
              {Object.keys(motionProfiles).map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <button type="button" aria-pressed={reducedPreview} onClick={toggleReduced} className={`${pill(reducedPreview)} min-h-10`} data-testid="reduced-preview">
            Aperçu reduced motion : {reducedPreview ? "activé" : "désactivé"}
          </button>
          <MotionPreferences labels={{ legend: "Mouvement (global)", auto: "Auto", full: "Complet", reduced: "Réduit" }} />
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[250px_1fr]">
        <nav aria-label="Catalogue" className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
          {groups.map(({ category, entries }) => (
            <div key={category} className="mb-5" data-category={category}>
              <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-white/45 uppercase">
                {category} <span className="text-white/30">({entries.length})</span>
              </p>
              <ul className="flex flex-wrap gap-1 lg:flex-col">
                {entries.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={item.id === entry.id ? "true" : undefined}
                      onClick={() => select(item.id)}
                      data-demo={item.id}
                      className={`w-full rounded-control px-3 py-2 text-left text-sm transition-surface ${item.id === entry.id ? "bg-white/8 text-white" : "text-white/65 hover:bg-white/4 hover:text-white"}`}
                    >
                      {item.name}
                      {item.since === "v2" ? <span className="ml-2 text-[10px] text-accent-light">V2</span> : null}
                      {DEMOS[item.id].documentation ? <span className="ml-2 text-[10px] text-white/40">doc</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {filtered.length === 0 && <p className="text-sm text-white/50">Aucun résultat.</p>}
        </nav>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-white/45">
                {entry.category} · <code>{entry.id}</code> · {entry.compatibility.rendering === "server" ? "Server Component" : entry.compatibility.rendering === "client" ? "îlot client" : "CSS"}
              </p>
              <h2 className="font-heading text-2xl font-semibold text-white" data-testid="demo-title">
                {entry.name}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-white/60">{entry.description}</p>
            </div>
            <div role="tablist" aria-label="Mode" className="inline-flex rounded-full border border-line p-1">
              {[
                ["preview", "Aperçu"],
                ["compare", "Comparateur"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={tab === id}
                  onClick={() => {
                    setTab(id)
                    setReplay((n) => n + 1)
                  }}
                  className={`min-h-9 rounded-full px-4 text-sm ${tab === id ? "bg-white/10 text-white" : "text-white/60"}`}
                  data-testid={`tab-${id}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="infra-control"
              onClick={() => {
                setPaused(false)
                setReplay((n) => n + 1)
              }}
              aria-label="Rejouer"
              data-testid="replay"
              disabled={demo.replayless}
            >
              <Play size={15} aria-hidden="true" />
            </button>
            <button type="button" className="infra-control" onClick={togglePause} aria-pressed={paused} aria-label={paused ? "Reprendre" : "Pause (animations CSS / Web)"}>
              <Pause size={15} aria-hidden="true" />
            </button>
            <button type="button" className="infra-control" onClick={reset} aria-label="Réinitialiser les paramètres" data-testid="reset">
              <RotateCcw size={15} aria-hidden="true" />
            </button>
            <span className="mx-2 h-6 w-px bg-white/10" aria-hidden="true" />
            {WIDTHS.map((value) => (
              <button key={value ?? "full"} type="button" aria-pressed={width === value} onClick={() => setWidth(value)} className={pill(width === value)}>
                {value ? `${value} px` : "Pleine largeur"}
              </button>
            ))}
          </div>

          {tab === "preview" || !comparable ? (
            <>
              {tab === "compare" && (
                <p className="mt-4 text-sm text-white/60">
                  Effet global, épinglé ou piloté par la page : une comparaison côte à côte fausserait le résultat. Utilisez le sélecteur de profil et l&apos;aperçu reduced motion.
                </p>
              )}
              <LabScope profile={profile} reduced={reducedPreview} width={width ?? undefined} signals={signals}>
                <div
                  ref={previewRef}
                  key={`${entry.id}-${replay}`}
                  data-motion-profile={reducedPreview ? "reduced" : profile}
                  data-paused={paused ? "" : undefined}
                  data-testid="preview"
                  className="lab-preview mlab-preview relative mt-4 rounded-panel border border-line bg-ink p-6 sm:p-10"
                  style={{ ...profileCssVars(motionProfiles[reducedPreview ? "reduced" : profile]), maxWidth: width ? `${width}px` : undefined }}
                >
                  {demo.render(params, { replay })}
                </div>
              </LabScope>
            </>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2 2xl:grid-cols-3" data-testid="compare">
              {COMPARE.map((variant) => (
                <CompareCell key={`${variant.id}-${replay}`} variant={variant} demo={demo} params={params} replay={replay} paused={paused} signals={signals} />
              ))}
              <p className="text-xs text-white/50 md:col-span-2 2xl:col-span-3">
                Durées et distances calculées à partir des tokens et des facteurs de profil ; palier calculé par detectQuality() avec les signaux de cet appareil ; « mesuré » = animations Web réellement présentes dans la cellule (getAnimations). Aucune mesure de performance.
              </p>
            </div>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
            <section aria-label="Paramètres" className={`${box} grid content-start gap-4`} data-testid="controls">
              {Object.keys(demo.controls).length ? (
                Object.entries(demo.controls).map(([name, def]) => <Control key={name} name={name} def={def} value={params[name]} onChange={(value) => setParam(name, value)} />)
              ) : (
                <p className="text-white/50">Aucun paramètre : interagissez avec l&apos;aperçu.</p>
              )}
            </section>
            <section aria-label="Code d'utilisation" className="relative rounded-card border border-line bg-[#060d15]">
              <button type="button" onClick={copy} className="absolute top-3 right-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-white">
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? "Copié" : "Copier"}
              </button>
              <pre className="mlab-code overflow-x-auto p-5 pr-24 text-[13px] leading-relaxed text-white/85">
                <code data-testid="code">{fullCode}</code>
              </pre>
              <p className="sr-only" aria-live="polite">
                {copied ? "Code copié" : ""}
              </p>
            </section>
          </div>

          <section aria-label="Props" className="mt-6 overflow-x-auto rounded-card border border-line">
            <table className="w-full min-w-[560px] text-left text-sm text-white/80">
              <caption className="sr-only">Props de {entry.name}</caption>
              <thead className="bg-white/5 text-xs text-white/50 uppercase">
                <tr>
                  <th className="px-4 py-2">Prop</th>
                  <th className="px-4 py-2">Type</th>
                  <th className="px-4 py-2">Défaut</th>
                  <th className="px-4 py-2">Description</th>
                </tr>
              </thead>
              <tbody>
                {entry.props.map((prop) => (
                  <tr key={prop.name} className="border-t border-line align-top">
                    <td className="px-4 py-2 font-mono text-xs text-white">
                      {prop.name}
                      {prop.required ? <span className="text-accent-light"> *</span> : null}
                    </td>
                    <td className="px-4 py-2 font-mono text-xs">{prop.type}</td>
                    <td className="px-4 py-2 font-mono text-xs">{prop.default === undefined ? "—" : prop.default === null ? "CSS / token" : String(prop.default)}</td>
                    <td className="px-4 py-2">{prop.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
            {[
              ["Fichiers (fermeture d'import)", entry.files.length ? entry.files.join(" · ") : "aucun (CSS seul)"],
              ["Styles", entry.styles.join(" · ") || "aucun"],
              ["Dépendances obligatoires", entry.dependencies.required.join(", ") || "aucune"],
              ["Dépendances optionnelles", entry.dependencies.optional.join(", ") || "aucune"],
              ["À monter une fois dans l'app", entry.companions.join(" · ") || "rien"],
              ["Licences", entry.licenses.map((l) => `${l.name} : ${l.license}`).join(" · ")],
              ["Installation (vision cible, CLI non publié)", `${plan.command}${plan.packages.length ? ` · npm i ${plan.packages.join(" ")}` : ""}`],
              ["Profils recommandés", entry.profiles.join(", ")],
              ["Inspiration", entry.inspiration.join(", ")],
              ["Mobile", entry.compatibility.mobile],
              ["Reduced motion", entry.compatibility.reducedMotion],
              ["Contraintes", entry.constraints.join(" ")],
            ].map(([label, value]) => (
              <div key={label} className={box}>
                <dt className="text-xs font-semibold tracking-[0.14em] text-white/45 uppercase">{label}</dt>
                <dd className="mt-1.5 wrap-break-word">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  )
}
