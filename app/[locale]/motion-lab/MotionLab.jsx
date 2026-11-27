"use client"

import { useMemo, useState } from "react"
import { Check, Copy, Pause, Play, RotateCcw, Search } from "lucide-react"
import SplitText from "../../_components/motion/text/SplitText"
import RollingText from "../../_components/motion/text/RollingText"
import RotatingText from "../../_components/motion/text/RotatingText"
import TextScramble from "../../_components/motion/text/TextScramble"
import ScrollReveal from "../../_components/motion/scroll/ScrollReveal"
import MagneticButton from "../../_components/motion/interactions/MagneticButton"
import SpotlightCard from "../../_components/motion/interactions/SpotlightCard"
import PointerTilt from "../../_components/motion/interactions/PointerTilt"
import InfiniteMarquee from "../../_components/motion/visuals/InfiniteMarquee"
import AnimatedCounter from "../../_components/motion/visuals/AnimatedCounter"
import AnimatedSVG from "../../_components/motion/visuals/AnimatedSVG"
import SuccessCheck from "../../_components/motion/feedback/SuccessCheck"
import MotionPreferences from "../../_components/motion/core/MotionPreferences"
import { motionProfiles } from "../../_components/motion/core/motion.config"
import { durations, distances, easings } from "../../_components/motion/core/motion.tokens"
import { MonogramShapes } from "../../_components/Logo"

const EASINGS = Object.keys(easings)
const VARIANTS = ["fade", "fade-up", "fade-down", "fade-left", "fade-right", "scale", "blur", "mask", "clip", "image"]
const WIDTHS = [320, 390, 768, null]

/** Parameter definitions shared by entries (unit in the label). */
const PARAMS = {
  duration: { label: "Durée (ms)", type: "range", min: 100, max: 2400, step: 50 },
  delay: { label: "Délai (ms)", type: "range", min: 0, max: 1500, step: 50 },
  stagger: { label: "Stagger (ms)", type: "range", min: 0, max: 200, step: 2 },
  easing: { label: "Courbe", type: "select", options: EASINGS },
  variant: { label: "Variante", type: "select", options: VARIANTS },
  intensity: { label: "Intensité", type: "select", options: ["subtle", "normal", "strong"] },
  strength: { label: "Force (0–1)", type: "range", min: 0, max: 1, step: 0.05 },
  radius: { label: "Rayon (px)", type: "range", min: 40, max: 320, step: 10 },
  size: { label: "Taille de la lumière (px)", type: "range", min: 120, max: 800, step: 20 },
  tilt: { label: "Rotation max. (°)", type: "range", min: 0, max: 20, step: 1 },
  inertia: { label: "Inertie (0–1)", type: "range", min: 0.02, max: 0.6, step: 0.02 },
  speed: { label: "Vitesse (s / boucle)", type: "range", min: 8, max: 80, step: 2 },
  reverse: { label: "Sens inverse", type: "checkbox" },
  interval: { label: "Intervalle (ms)", type: "range", min: 800, max: 5000, step: 100 },
  value: { label: "Valeur réelle", type: "range", min: 1, max: 5000, step: 1 },
}

const title = "font-heading text-4xl font-bold tracking-tight text-white sm:text-5xl"
const box = "rounded-card border border-line bg-surface/70 p-5 text-sm text-white/80"

/**
 * Catalogue: one entry per kit component, with a live preview, the parameters
 * exposed in the lab, the generated usage code and the documentation.
 * `source` refers to docs/motion/REFERENCE_ANIMATIONS.md identifiers.
 */
const CATALOG = [
  {
    id: "split-chars",
    category: "Texte",
    name: "SplitText — lettres",
    file: "text/SplitText.tsx",
    description: "Révélation lettre par lettre depuis un masque de ligne de base (signature S1).",
    defaults: { duration: 1200, stagger: 34, delay: 0, easing: "enter" },
    render: (p) => (
      <SplitText by="chars" trigger="load" text="Paterne Motion" duration={p.duration} stagger={p.stagger} delay={p.delay} easing={p.easing} className={`${title} uppercase`} />
    ),
    code: (p) => `<SplitText as="h1" by="chars" trigger="load" duration={${p.duration}} stagger={${p.stagger}} delay={${p.delay}} easing="${p.easing}">\n  Paterne Motion\n</SplitText>`,
    source: "R2 — lettres géantes du hero (1200 ms, 60 ms, .22,.8,.2,1)",
    deps: "Aucune. Server Component (aucun JS pour trigger=\"load\").",
    use: "Nom, titre principal court.",
    avoid: "Paragraphes, textes longs (lecture lettre par lettre évitée : texte complet en sr-only).",
    mobile: "Identique ; taille de police fluide.",
    reduced: "Texte affiché immédiatement.",
  },
  {
    id: "masked-words",
    category: "Texte",
    name: "MaskedText — mots",
    file: "text/MaskedText.tsx",
    description: "Mots qui montent d'un masque : titres de sections, déclenché au scroll en usage réel.",
    defaults: { duration: 950, stagger: 60, delay: 0, easing: "enter" },
    render: (p) => (
      <SplitText trigger="load" text="Construire des solutions utiles." duration={p.duration} stagger={p.stagger} delay={p.delay} easing={p.easing} className={title} />
    ),
    code: (p) => `<MaskedText as="h2" duration={${p.duration}} stagger={${p.stagger}} delay={${p.delay}} easing="${p.easing}">\n  Construire des solutions utiles.\n</MaskedText>`,
    source: "R2 — lignes sous masque (translateY 110 % → 0, 1100 ms)",
    deps: "Aucune. Déclenchement au scroll : MotionObserver.",
    use: "Titres de sections, phrases éditoriales.",
    avoid: "Boutons, labels, textes d'interface.",
    mobile: "Identique.",
    reduced: "Texte affiché immédiatement.",
  },
  {
    id: "blur-words",
    category: "Texte",
    name: "SplitText — flou",
    file: "text/SplitText.tsx",
    description: "Mots qui apparaissent depuis un flou léger (chapô, phrase d'accroche).",
    defaults: { duration: 700, stagger: 28, delay: 0, easing: "enter" },
    render: (p) => (
      <SplitText trigger="load" effect="blur" mask={false} text="Je conçois des applications métier et je les accompagne jusqu'en production." duration={p.duration} stagger={p.stagger} delay={p.delay} easing={p.easing} className="font-heading text-2xl text-white" />
    ),
    code: (p) => `<SplitText as="p" effect="blur" mask={false} duration={${p.duration}} stagger={${p.stagger}} delay={${p.delay}}>\n  …\n</SplitText>`,
    source: "R1 — TextGenerateEffect (flou 10 px → 0), accéléré",
    deps: "Aucune.",
    use: "Chapô, accroche courte.",
    avoid: "Plus de 2 phrases (filtre flou coûteux sur de longs textes).",
    mobile: "Identique.",
    reduced: "Texte net immédiatement.",
  },
  {
    id: "rolling",
    category: "Texte",
    name: "RollingText — survol",
    file: "text/RollingText.tsx",
    description: "Le libellé roule vers une copie de lui-même au survol ou au focus clavier.",
    defaults: {},
    render: () => (
      <div className="flex flex-wrap gap-6 text-lg font-semibold text-white">
        {["Réalisations", "Expertise", "Contact"].map((label) => (
          <a key={label} href="#lab" className="inline-flex">
            <RollingText>{label}</RollingText>
          </a>
        ))}
      </div>
    ),
    code: () => `<a href="/work">\n  <RollingText>Réalisations</RollingText>\n</a>`,
    source: "R2 — liens texte qui roule (450 ms)",
    deps: "Aucune (CSS).",
    use: "Liens de navigation, liens de pied de page.",
    avoid: "Textes sur plusieurs lignes.",
    mobile: "Sans effet (pas de survol), lien inchangé.",
    reduced: "Aucun mouvement.",
  },
  {
    id: "rotating",
    category: "Texte",
    name: "RotatingText",
    file: "text/RotatingText.tsx",
    description: "Alternance de courtes expressions avec un masque vertical ; pause hors écran, onglet masqué, survol.",
    defaults: { interval: 2600 },
    render: (p) => (
      <p className="font-heading text-3xl font-semibold text-white">
        Je construis <RotatingText items={["des applications métier", "des API", "des plateformes SaaS"]} interval={p.interval} className="text-accent-light" />
      </p>
    ),
    code: (p) => `<RotatingText items={focus} interval={${p.interval}} />`,
    source: "Initiative (aucune référence directe)",
    deps: "Aucune (îlot client léger).",
    use: "Domaines d'intervention, rôles.",
    avoid: "Information essentielle (la liste complète est lue une fois par les lecteurs d'écran).",
    mobile: "Identique.",
    reduced: "Premier élément figé.",
  },
  {
    id: "scramble",
    category: "Texte",
    name: "TextScramble",
    file: "text/TextScramble.tsx",
    description: "Décodage du texte à travers des glyphes techniques, à chaque changement.",
    defaults: { duration: 700 },
    render: (p, replay) => <TextScramble key={replay} text="Déploiement terminé en production." duration={p.duration} className="font-mono text-2xl text-accent-light" />,
    code: (p) => `<TextScramble text={status} duration={${p.duration}} />`,
    source: "Initiative (laboratoire)",
    deps: "Aucune (îlot client).",
    use: "Lignes d'état techniques courtes.",
    avoid: "Titres, textes à lire.",
    mobile: "Identique.",
    reduced: "Texte final immédiat.",
  },
  {
    id: "reveal",
    category: "Scroll",
    name: "ScrollReveal — variantes",
    file: "scroll/ScrollReveal.tsx",
    description: "10 variantes d'apparition au scroll (IntersectionObserver + CSS), options de durée, délai, intensité, courbe.",
    defaults: { variant: "fade-up", intensity: "normal", duration: 720, delay: 0, easing: "enter" },
    render: (p) => (
      <ul className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <ScrollReveal key={i} as="li" index={i} variant={p.variant} intensity={p.intensity} duration={p.duration} delay={p.delay} easing={p.easing} className="h-32 rounded-card border border-line bg-gradient-to-br from-institutional/60 to-surface" style={{ "--reveal-radius": "1rem" }}>
            <span className="block p-4 font-heading text-white">{String(i + 1).padStart(2, "0")}</span>
          </ScrollReveal>
        ))}
      </ul>
    ),
    code: (p) => `<ScrollReveal variant="${p.variant}" intensity="${p.intensity}" duration={${p.duration}} delay={${p.delay}} easing="${p.easing}" index={i}>\n  …\n</ScrollReveal>`,
    source: "R2 — apparition 40 px / 1000 ms ; masques R2 (clip-path)",
    deps: "Aucune. Server Component + MotionObserver.",
    use: "Blocs de contenu, cartes, visuels.",
    avoid: "Éléments ayant un `translate` au survol (utiliser un wrapper).",
    mobile: "Distances réduites par profil.",
    reduced: "Contenu visible immédiatement.",
  },
  {
    id: "spotlight",
    category: "Interactions",
    name: "SpotlightCard",
    file: "interactions/SpotlightCard.tsx",
    description: "Lumière et bordure lumineuse qui suivent le pointeur dans une carte.",
    defaults: { size: 420 },
    render: (p) => (
      <SpotlightCard size={p.size} className="rounded-card border border-line bg-surface/60 p-10">
        <p className="font-heading text-2xl font-semibold text-white">Survolez cette carte</p>
        <p className="mt-2 text-white/60">Variables CSS, aucun rendu React par mouvement.</p>
      </SpotlightCard>
    ),
    code: (p) => `<SpotlightCard size={${p.size}} className="rounded-card border">\n  …\n</SpotlightCard>`,
    source: "R1 — Spotlight (Aceternity, réimplémenté)",
    deps: "Aucune (îlot client).",
    use: "Cartes de projets, tuiles Bento.",
    avoid: "Listes denses, formulaires.",
    mobile: "Désactivé (souris uniquement).",
    reduced: "Effet conservé (aucun mouvement, simple éclairage).",
  },
  {
    id: "magnetic",
    category: "Interactions",
    name: "MagneticButton",
    file: "interactions/MagneticButton.tsx",
    description: "Le bouton est attiré par le pointeur à proximité, retour élastique.",
    defaults: { strength: 0.3, radius: 160 },
    render: (p) => (
      <div className="flex justify-center py-10">
        <MagneticButton strength={p.strength} radius={p.radius}>
          <button type="button" className="inline-flex h-32 w-32 items-center justify-center rounded-full bg-accent font-semibold text-white">
            <span data-magnetic-inner="">Me contacter</span>
          </button>
        </MagneticButton>
      </div>
    ),
    code: (p) => `<MagneticButton strength={${p.strength}} radius={${p.radius}}>\n  <ButtonLink href="/contact"><span data-magnetic-inner>Me contacter</span></ButtonLink>\n</MagneticButton>`,
    source: "R2 — boutons magnétiques (rayon 160 px, force 0,3, retour 400 ms)",
    deps: "Aucune (îlot client).",
    use: "CTA principaux.",
    avoid: "Liens de navigation, champs, éléments rapprochés.",
    mobile: "Désactivé.",
    reduced: "Désactivé.",
  },
  {
    id: "tilt",
    category: "Interactions",
    name: "PointerTilt",
    file: "interactions/PointerTilt.jsx",
    description: "Scène en perspective pilotée par le pointeur, couches de profondeur, inertie.",
    defaults: { tilt: 6, inertia: 0.12 },
    render: (p) => (
      <PointerTilt minWidth={0} maxRotateX={p.tilt} maxRotateY={p.tilt} inertia={p.inertia}>
        <div className="relative mx-auto aspect-[16/9] max-w-xl">
          <div className="tilt-layer absolute inset-0 rounded-card border border-line bg-surface" style={{ "--depth": 6 }} />
          <div className="tilt-layer absolute inset-[18%] rounded-card border border-accent/40 bg-institutional/50" style={{ "--depth": 18 }} />
          <div className="tilt-layer absolute inset-[38%] rounded-full bg-accent" style={{ "--depth": 32 }} />
        </div>
      </PointerTilt>
    ),
    code: (p) => `<PointerTilt maxRotateX={${p.tilt}} maxRotateY={${p.tilt}} inertia={${p.inertia}}>\n  <div className="tilt-layer" style={{ "--depth": 14 }}>…</div>\n</PointerTilt>`,
    source: "Portfolio initial (PointerTilt), enrichi ; R1 — PinContainer",
    deps: "Aucune (îlot client, rAF à la demande).",
    use: "Compositions visuelles (hero, aperçus produit).",
    avoid: "Texte à lire, cartes en grille.",
    mobile: "Désactivé (pointeur fin, largeur min. configurable).",
    reduced: "Désactivé.",
  },
  {
    id: "marquee",
    category: "Visuels",
    name: "InfiniteMarquee",
    file: "visuals/InfiniteMarquee.tsx",
    description: "Bandeau infini en CSS, pause au survol, au focus et hors écran.",
    defaults: { speed: 30, reverse: false },
    render: (p) => (
      <InfiniteMarquee speed={p.speed} reverse={p.reverse} label="Technologies">
        {["Next.js", "NestJS", "PostgreSQL", "Docker", "Nginx", "Prisma"].map((name) => (
          <li key={name} className="font-heading text-4xl font-bold whitespace-nowrap text-white/80">
            {name}
          </li>
        ))}
      </InfiniteMarquee>
    ),
    code: (p) => `<InfiniteMarquee speed={${p.speed}}${p.reverse ? " reverse" : ""} pauseOnHover label="Technologies">\n  {items.map((item) => <li key={item}>{item}</li>)}\n</InfiniteMarquee>`,
    source: "R1 — InfiniteMovingCards (30–80 s, bords en fondu)",
    deps: "Aucune (Server Component, CSS).",
    use: "Technologies réelles, domaines.",
    avoid: "Information unique (dupliquer ailleurs ou `decorative`).",
    mobile: "Identique.",
    reduced: "Liste statique qui passe à la ligne.",
  },
  {
    id: "counter",
    category: "Visuels",
    name: "AnimatedCounter",
    file: "visuals/AnimatedCounter.tsx",
    description: "Compte jusqu'à une valeur réelle à l'entrée dans le viewport (easeOutQuart).",
    defaults: { value: 120, duration: 1100 },
    render: (p, replay) => <AnimatedCounter key={replay} value={p.value} duration={p.duration} className="font-heading text-7xl font-extrabold text-white" />,
    code: (p) => `<AnimatedCounter value={${p.value}} duration={${p.duration}} />`,
    source: "R2 — section chiffres (1100 ms, easeOutQuart)",
    deps: "Aucune (îlot client).",
    use: "Chiffres vérifiables uniquement.",
    avoid: "Statistiques inventées (interdit sur le portfolio).",
    mobile: "Identique.",
    reduced: "Valeur finale affichée.",
  },
  {
    id: "svg",
    category: "Visuels",
    name: "AnimatedSVG — monogramme",
    file: "visuals/AnimatedSVG.tsx",
    description: "Formes SVG tracées puis remplies (signature S2).",
    defaults: {},
    render: () => (
      <AnimatedSVG viewBox="0 0 618 768" className="mx-auto h-56 text-accent" stroke={4}>
        <MonogramShapes />
      </AnimatedSVG>
    ),
    code: () => `<AnimatedSVG viewBox="0 0 618 768">\n  <polygon points="…" style={{ "--pi": 0 }} />\n</AnimatedSVG>`,
    source: "R2 — cercle tracé (stroke-dashoffset 2400 ms), appliqué au monogramme PS",
    deps: "Aucune (Server Component, CSS).",
    use: "Logo, signature, intro, pied de page.",
    avoid: "Icônes d'interface.",
    mobile: "Identique.",
    reduced: "Forme pleine immédiatement.",
  },
  {
    id: "feedback",
    category: "Feedback",
    name: "SuccessCheck & présence",
    file: "feedback/SuccessCheck.tsx",
    description: "Coche dessinée et apparition « pop » d'un message ; secousse pour une erreur.",
    defaults: {},
    render: (p, replay) => (
      <div key={replay} className="grid gap-4 sm:grid-cols-2">
        <p data-presence="pop" className={`${box} flex items-center gap-3 border-success/30`}>
          <SuccessCheck className="text-success" /> Message envoyé (après réponse serveur).
        </p>
        <p data-presence="shake" className={`${box} border-red-400/30`}>
          Erreur : réessayez dans un instant.
        </p>
      </div>
    ),
    code: () => `<p data-presence="pop"><SuccessCheck /> {labels.success}</p>\n<p data-presence="shake">{labels.error}</p>`,
    source: "Initiative (formulaire de contact)",
    deps: "Aucune (CSS).",
    use: "Retours de formulaires, confirmations réelles.",
    avoid: "Confirmation non liée à une réponse serveur.",
    mobile: "Identique.",
    reduced: "Message affiché sans mouvement.",
  },
]

const CATEGORIES = [...new Set(CATALOG.map((entry) => entry.category))]

/** Profiles compared side by side; "initial" reproduces the portfolio before the redesign (520 ms, 14 px). */
const COMPARE = [
  { id: "initial", label: "Portfolio initial", vars: { "--pm-scale-duration": 520 / durations.section, "--pm-scale-distance": 14 / distances.md, "--pm-scale-stagger": 70 / 90 } },
  { id: "cinematic", label: "Cinematic (site public)" },
  { id: "professional", label: "Professional (variante légère)" },
  { id: "minimal", label: "Minimal (dashboard)" },
]

function scaled(profileId, base, key) {
  const profile = motionProfiles[profileId]
  if (!profile) return Math.round(base * (key === "duration" ? 520 / durations.section : 14 / distances.md))
  return Math.round(base * profile[key])
}

function Param({ name, value, onChange }) {
  const def = PARAMS[name]
  const id = `lab-${name}`
  if (def.type === "select") {
    return (
      <label htmlFor={id} className="grid gap-1.5 text-xs text-white/70">
        {def.label}
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="min-h-10 rounded-control border border-white/15 bg-ink px-3 text-sm text-white">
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
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
        {def.label}
      </label>
    )
  }
  return (
    <label htmlFor={id} className="grid gap-1.5 text-xs text-white/70">
      <span className="flex justify-between">
        {def.label} <output className="font-mono text-white">{value}</output>
      </span>
      <input id={id} type="range" min={def.min} max={def.max} step={def.step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

export default function MotionLab() {
  const [query, setQuery] = useState("")
  const [activeId, setActiveId] = useState(CATALOG[0].id)
  const [paramsById, setParamsById] = useState({})
  const [replay, setReplay] = useState(0)
  const [paused, setPaused] = useState(false)
  const [profile, setProfile] = useState("cinematic")
  const [width, setWidth] = useState(null)
  const [tab, setTab] = useState("preview")
  const [copied, setCopied] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? CATALOG.filter((entry) => `${entry.name} ${entry.description} ${entry.category}`.toLowerCase().includes(q)) : CATALOG
  }, [query])

  const entry = CATALOG.find((item) => item.id === activeId) ?? CATALOG[0]
  const params = { ...entry.defaults, ...paramsById[entry.id] }
  const code = entry.code(params)

  const setParam = (name, value) => {
    setParamsById((all) => ({ ...all, [entry.id]: { ...all[entry.id], [name]: value } }))
    setReplay((n) => n + 1)
  }
  const reset = () => {
    setParamsById((all) => ({ ...all, [entry.id]: {} }))
    setPaused(false)
    setReplay((n) => n + 1)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div id="lab" className="mx-auto max-w-[90rem] px-4 pt-8 pb-20 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-accent-light uppercase">Paterne Motion Kit</p>
          <h1 className="mt-2 font-heading text-4xl font-bold tracking-tight text-white">Motion Lab</h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">Laboratoire interne : non référencé, inaccessible en production sans activation explicite et session administrateur.</p>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <label className="relative grid gap-1.5 text-xs text-white/70">
            Recherche
            <Search size={15} aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 text-white/40" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" className="min-h-10 rounded-control border border-white/15 bg-ink pr-3 pl-9 text-sm text-white" />
          </label>
          <label className="grid gap-1.5 text-xs text-white/70">
            Profil
            <select value={profile} onChange={(e) => { setProfile(e.target.value); setReplay((n) => n + 1) }} className="min-h-10 rounded-control border border-white/15 bg-ink px-3 text-sm text-white">
              {Object.keys(motionProfiles).map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <MotionPreferences labels={{ legend: "Mouvement (global)", auto: "Auto", full: "Complet", reduced: "Réduit" }} />
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Catalogue" className="lg:sticky lg:top-24 lg:self-start">
          {CATEGORIES.map((category) => {
            const items = filtered.filter((item) => item.category === category)
            if (!items.length) return null
            return (
              <div key={category} className="mb-5">
                <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-white/45 uppercase">{category}</p>
                <ul className="flex flex-wrap gap-1 lg:flex-col">
                  {items.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-current={item.id === entry.id ? "true" : undefined}
                        onClick={() => { setActiveId(item.id); setReplay((n) => n + 1); setPaused(false) }}
                        className={`w-full rounded-control px-3 py-2 text-left text-sm transition-surface ${item.id === entry.id ? "bg-white/[0.08] text-white" : "text-white/65 hover:bg-white/[0.04] hover:text-white"}`}
                      >
                        {item.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
          {filtered.length === 0 && <p className="text-sm text-white/50">Aucun résultat.</p>}
        </nav>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-2xl font-semibold text-white">{entry.name}</h2>
              <p className="mt-1 text-sm text-white/60">{entry.description}</p>
            </div>
            <div role="tablist" aria-label="Mode" className="inline-flex rounded-full border border-line p-1">
              {[["preview", "Aperçu"], ["compare", "Comparateur"]].map(([id, label]) => (
                <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => { setTab(id); setReplay((n) => n + 1) }} className={`min-h-9 rounded-full px-4 text-sm ${tab === id ? "bg-white/[0.1] text-white" : "text-white/60"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button type="button" className="infra-control" onClick={() => { setPaused(false); setReplay((n) => n + 1) }} aria-label="Rejouer">
              <Play size={15} aria-hidden="true" />
            </button>
            <button type="button" className="infra-control" onClick={() => setPaused((v) => !v)} aria-pressed={paused} aria-label={paused ? "Reprendre" : "Pause"}>
              <Pause size={15} aria-hidden="true" />
            </button>
            <button type="button" className="infra-control" onClick={reset} aria-label="Réinitialiser">
              <RotateCcw size={15} aria-hidden="true" />
            </button>
            <span className="mx-2 h-6 w-px bg-white/10" aria-hidden="true" />
            {WIDTHS.map((value) => (
              <button key={value ?? "full"} type="button" aria-pressed={width === value} onClick={() => setWidth(value)} className={`min-h-9 rounded-full border px-3 text-xs ${width === value ? "border-accent-light text-white" : "border-white/15 text-white/60"}`}>
                {value ? `${value} px` : "Pleine largeur"}
              </button>
            ))}
          </div>

          {tab === "preview" ? (
            <div
              key={`${entry.id}-${replay}`}
              data-motion-profile={profile}
              data-paused={paused ? "" : undefined}
              className="lab-preview mt-4 overflow-hidden rounded-panel border border-line bg-ink p-6 sm:p-10"
              style={{ maxWidth: width ? `${width}px` : undefined }}
            >
              {entry.render(params, replay)}
            </div>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {COMPARE.map((variant) => (
                <figure key={`${variant.id}-${replay}`} className="overflow-hidden rounded-panel border border-line bg-ink">
                  <figcaption className="flex flex-wrap justify-between gap-2 border-b border-line px-4 py-2 text-xs text-white/60">
                    <span className="font-semibold text-white">{variant.label}</span>
                    <span>
                      section {scaled(variant.id, durations.section, "duration")} ms · distance {scaled(variant.id, distances.md, "distance")} px
                    </span>
                  </figcaption>
                  <div data-motion-profile={variant.vars ? undefined : variant.id} data-paused={paused ? "" : undefined} className="lab-preview p-5" style={variant.vars}>
                    {entry.render(params, replay)}
                  </div>
                </figure>
              ))}
              <p className="text-xs text-white/50 md:col-span-2">
                Valeurs calculées à partir des tokens et des facteurs de profil (pas de mesure de performance). Variante mobile : bouton « 390 px » ; variante reduced motion : préférence « Réduit » ci-dessus.
              </p>
            </div>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,320px)_1fr]">
            <section aria-label="Paramètres" className={`${box} grid content-start gap-4`}>
              {Object.keys(entry.defaults).length ? (
                Object.keys(entry.defaults).map((name) => <Param key={name} name={name} value={params[name]} onChange={(value) => setParam(name, value)} />)
              ) : (
                <p className="text-white/50">Aucun paramètre : interagissez avec l’aperçu.</p>
              )}
            </section>
            <section aria-label="Code d'utilisation" className="relative rounded-card border border-line bg-[#060d15]">
              <button type="button" onClick={copy} className="absolute top-3 right-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs text-white">
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? "Copié" : "Copier"}
              </button>
              <pre className="overflow-x-auto p-5 pr-24 text-[13px] leading-relaxed text-white/85">
                <code>{code}</code>
              </pre>
              <p className="sr-only" aria-live="polite">
                {copied ? "Code copié" : ""}
              </p>
            </section>
          </div>

          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-3">
            {[
              ["Fichier", `app/_components/motion/${entry.file}`],
              ["Dépendances", entry.deps],
              ["Licence", "Code original (projet), réutilisable dans les projets de l'auteur."],
              ["Inspiration", entry.source],
              ["Recommandé", entry.use],
              ["Déconseillé", entry.avoid],
              ["Mobile", entry.mobile],
              ["Reduced motion", entry.reduced],
              ["Valeurs par défaut", Object.entries(entry.defaults).map(([k, v]) => `${k}: ${v}`).join(" · ") || "—"],
            ].map(([label, value]) => (
              <div key={label} className={box}>
                <dt className="text-xs font-semibold tracking-[0.14em] text-white/45 uppercase">{label}</dt>
                <dd className="mt-1.5 break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  )
}
