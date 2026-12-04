"use client"

import { useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import SplitText from "../../_components/motion/text/SplitText"
import MaskedText from "../../_components/motion/text/MaskedText"
import RollingText from "../../_components/motion/text/RollingText"
import RotatingText from "../../_components/motion/text/RotatingText"
import TextScramble from "../../_components/motion/text/TextScramble"
import VelocityMarquee from "../../_components/motion/text/VelocityMarquee"
import ScrollTextFill from "../../_components/motion/text/ScrollTextFill"
import TextWave from "../../_components/motion/text/TextWave"
import CharacterDisplacement from "../../_components/motion/text/CharacterDisplacement"
import ScrollReveal from "../../_components/motion/scroll/ScrollReveal"
import ScrollScene from "../../_components/motion/scroll/ScrollScene"
import Parallax from "../../_components/motion/scroll/Parallax"
import ScrollProgress from "../../_components/motion/scroll/ScrollProgress"
import StickyStory from "../../_components/motion/scroll/StickyStory"
import ScrollSpy from "../../_components/motion/scroll/ScrollSpy"
import ToneShift from "../../_components/motion/scroll/ToneShift"
import StackedCards from "../../_components/motion/scenes/StackedCards"
import HorizontalGallery from "../../_components/motion/scenes/HorizontalGallery"
import HoverImagePreview from "../../_components/motion/interactions/HoverImagePreview"
import ImageTrail from "../../_components/motion/images/ImageTrail"
import ImageSliceReveal from "../../_components/motion/images/ImageSliceReveal"
import LiquidImage from "../../_components/motion/images/LiquidImage"
import ShaderBackground from "../../_components/motion/backgrounds/ShaderBackground"
import AuroraBackground from "../../_components/motion/backgrounds/AuroraBackground"
import ParticleField from "../../_components/motion/backgrounds/ParticleField"
import FlowField from "../../_components/motion/creative/FlowField"
import MagneticButton from "../../_components/motion/interactions/MagneticButton"
import SpotlightCard from "../../_components/motion/interactions/SpotlightCard"
import BorderBeam from "../../_components/motion/interactions/BorderBeam"
import PointerTilt from "../../_components/motion/interactions/PointerTilt"
import HolographicCard from "../../_components/motion/interactions/HolographicCard"
import Pin3D from "../../_components/motion/interactions/Pin3D"
import IntroSequence from "../../_components/motion/transitions/IntroSequence"
import { SharedElement } from "../../_components/motion/transitions/PageTransition"
import SuccessCheck from "../../_components/motion/feedback/SuccessCheck"
import AnimatedSVG from "../../_components/motion/visuals/AnimatedSVG"
import AnimatedCounter from "../../_components/motion/visuals/AnimatedCounter"
import InfiniteMarquee from "../../_components/motion/visuals/InfiniteMarquee"
import { trackVelocity } from "../../_components/motion/core/motion.velocity"
import { useMotionQuality } from "../../_components/motion/hooks/useMotion"
import { easings } from "../../_components/motion/core/motion.tokens"
import { TRANSITION_VARIANTS, chooseTransition, scaleTimings, transitionPlan } from "../../_components/motion/core/motion.transitions"
import { MonogramShapes } from "../../_components/Logo"
import TimelineInspector, { inspectorCode } from "./TimelineInspector"

/* ------------------------------------------------------------- helpers */

const IMAGES = ["/projects/portfolio.png", "/projects/postIT.jpg", "/paterneSeka.jpeg"]
const EASINGS = Object.keys(easings)
const range = (label, min, max, step = 1) => ({ type: "range", label, min, max, step })
const select = (label, options) => ({ type: "select", label, options })
const toggle = (label) => ({ type: "checkbox", label })
const color = (label) => ({ type: "color", label })
const text = (label) => ({ type: "text", label })

/** JSX attribute for generated code. */
function a(name, value) {
  if (value === undefined || value === null) return ""
  if (value === true) return ` ${name}`
  if (typeof value === "string") return ` ${name}="${value}"`
  return ` ${name}={${JSON.stringify(value)}}`
}
const list = (value) => String(value).split(",").map((item) => item.trim()).filter(Boolean)

const title = "font-heading text-4xl font-bold tracking-tight text-white sm:text-5xl"
const card = "rounded-card border border-line bg-surface/70 p-5 text-sm text-white/80"
const hint = "mt-4 text-xs text-white/50"

/* ---------------------------------------------------------- mini demos */

function VelocityProbe({ mode }) {
  useEffect(() => trackVelocity(), [])
  return (
    <div className="grid gap-4">
      {["Vitesse", "de scroll"].map((word) => (
        <p key={word} data-velocity={mode} className={`${title} origin-center`}>
          {word}
        </p>
      ))}
      <p className={hint}>Faites défiler la page rapidement : l&apos;inclinaison suit --pm-velocity puis revient au repos.</p>
    </div>
  )
}

function SmoothScrollStatus() {
  const { settings } = useMotionQuality()
  const [active, setActive] = useState(null)
  useEffect(() => {
    const read = () => setActive(document.documentElement.hasAttribute("data-smooth-scroll"))
    read()
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-smooth-scroll"] })
    return () => observer.disconnect()
  }, [])
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      {[
        ["Lenis actif sur cette page", active === null ? "…" : active ? "oui" : "non"],
        ["Autorisé par le palier", settings.smoothScroll ? "oui" : "non"],
        ["Palier graphique", settings.quality],
      ].map(([label, value]) => (
        <div key={label} className={card}>
          <dt className="text-xs text-white/50">{label}</dt>
          <dd className="mt-1 font-mono text-lg text-white" data-testid={label}>
            {value}
          </dd>
        </div>
      ))}
      <p className={`${hint} sm:col-span-3`}>Moteur global (une instance montée par le layout) : non paramétrable dans un aperçu sans créer une seconde instance concurrente.</p>
    </dl>
  )
}

function MenuDemo({ p }) {
  const [open, setOpen] = useState(false)
  const x = p.origin === "droite" ? "calc(100% - 2.5rem)" : "2.5rem"
  return (
    <div className="relative h-96 overflow-hidden rounded-card border border-line bg-ink">
      <nav className="pm-menu absolute inset-0 z-10 grid content-center gap-2 bg-institutional px-10" data-open={open ? "" : undefined} style={{ "--menu-x": x, "--menu-y": "2rem" }} aria-hidden={!open} inert={!open}>
        {["Accueil", "Réalisations", "Expertise", "Contact"].slice(0, p.items).map((label, index) => (
          <a key={label} href="#lab" data-menu-item="" style={{ "--i": index }} className="block font-heading text-3xl font-bold text-white">
            {label}
          </a>
        ))}
      </nav>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`absolute top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white ${p.origin === "droite" ? "right-4" : "left-4"}`}
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
      >
        <span className="pm-burger">
          <span />
          <span />
          <span />
        </span>
      </button>
    </div>
  )
}

function BurgerDemo({ p }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex items-center justify-center gap-6 py-10" style={{ color: p.color }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-white/20" aria-label={open ? "Fermer" : "Ouvrir"}>
        <span className="pm-burger" style={{ scale: p.scale }}>
          <span />
          <span />
          <span />
        </span>
      </button>
      <span className="font-mono text-sm text-white/60">aria-expanded={String(open)}</span>
    </div>
  )
}

function PresenceDemo({ p }) {
  const [shown, setShown] = useState(0)
  return (
    <div className="grid gap-4">
      <button type="button" className="justify-self-start rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white" onClick={() => setShown((n) => n + 1)}>
        Afficher le message
      </button>
      {shown > 0 && (
        <p key={shown} data-presence={p.kind === "défaut" ? "" : p.kind} className={`${card} ${p.kind === "shake" ? "border-red-400/40" : "border-success/40"}`} role="status">
          {p.kind === "shake" ? "Erreur : réessayez dans un instant." : "Enregistré."}
        </p>
      )}
    </div>
  )
}

function SuccessDemo({ p }) {
  const [round, setRound] = useState(1)
  return (
    <div className="grid justify-items-start gap-4">
      <p key={round} data-presence="pop" className={`${card} flex items-center gap-3 border-success/30`} role="status">
        <SuccessCheck size={p.size} className="text-success" /> Message envoyé (après réponse serveur).
      </p>
      <button type="button" className="rounded-full border border-white/20 px-4 py-2 text-xs text-white" onClick={() => setRound((n) => n + 1)}>
        Rejouer la coche
      </button>
    </div>
  )
}

/** Replays the first-visit intro inside the preview (scoped by lab.css), then restores <html data-intro>. */
function IntroDemo({ p }) {
  const [round, setRound] = useState(0)
  useEffect(() => {
    if (!round) return
    const root = document.documentElement
    const previous = root.getAttribute("data-intro")
    root.setAttribute("data-intro", "full")
    const timer = window.setTimeout(() => {
      if (previous) root.setAttribute("data-intro", previous)
      else root.removeAttribute("data-intro")
    }, 2600)
    return () => {
      window.clearTimeout(timer)
      if (previous) root.setAttribute("data-intro", previous)
      else root.removeAttribute("data-intro")
    }
  }, [round])
  return (
    <div className="grid gap-4">
      <div className="mlab-intro-scope relative grid h-80 place-items-center rounded-card border border-line bg-surface/50">
        <p className="text-sm text-white/60">Contenu de la page sous l&apos;intro</p>
        {round > 0 && (
          <IntroSequence
            key={round}
            variant={p.variant}
            layers={p.layers}
            label={p.label || undefined}
            mark={
              <svg viewBox="0 0 618 768" className="pm-intro-mark" aria-hidden="true">
                <MonogramShapes />
              </svg>
            }
          />
        )}
      </div>
      <button type="button" className="justify-self-start rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white" onClick={() => setRound((n) => n + 1)} data-testid="intro-play">
        Jouer l&apos;intro
      </button>
      <p className={hint}>Rejoué en posant temporairement &lt;html data-intro=&quot;full&quot;&gt; (restauré après 2,6 s) ; overlay limité à l&apos;aperçu.</p>
    </div>
  )
}

/**
 * V3 route transitions, replayed on a local stage with the real plans
 * (core/motion.transitions.ts): cover → swap → reveal, Web Animations API.
 * Also shows which variant the policy picks for a few page pairs.
 */
function RouteTransitionDemo({ p }) {
  const stageRef = useRef(null)
  const [page, setPage] = useState(0)
  const [running, setRunning] = useState(false)
  const pages = ["Accueil", "Réalisations", "Étude de cas"]

  const play = async (event) => {
    const stage = stageRef.current
    if (!stage || running) return
    setRunning(true)
    const box = stage.getBoundingClientRect()
    const reduced = !document.documentElement.hasAttribute("data-motion-active")
    const plan = transitionPlan(p.variant, {
      direction: Number(p.direction) === -1 ? -1 : 1,
      x: event.clientX - box.left,
      y: event.clientY - box.top,
      width: box.width,
      height: box.height,
      rect: { top: box.height * 0.3, left: box.width * 0.35, width: box.width * 0.3, height: box.height * 0.4 },
    })
    const t = scaleTimings(plan, Number(p.speed))
    const panels = [...stage.querySelectorAll(".mlab-route-panel")].slice(0, plan.panels)
    stage.dataset.variant = p.variant
    panels.forEach((panel) => panel.setAttribute("data-active", ""))
    const run = (frames, duration, index) =>
      panels[index].animate(frames, { duration: reduced ? 0 : duration, delay: reduced ? 0 : t.delay(index), easing: plan.easing, fill: "both" })
    const cover = panels.map((_, index) => run(plan.cover(index), t.cover, index))
    await Promise.all(cover.map((animation) => animation.finished.catch(() => {})))
    setPage((value) => (value + 1) % pages.length)
    await new Promise((resolve) => setTimeout(resolve, reduced ? 0 : t.hold))
    cover.forEach((animation) => animation.cancel())
    const reveal = panels.map((_, index) => run(plan.reveal(index), t.reveal, index))
    await Promise.all(reveal.map((animation) => animation.finished.catch(() => {})))
    reveal.forEach((animation) => animation.cancel())
    panels.forEach((panel) => panel.removeAttribute("data-active"))
    setRunning(false)
  }

  const pairs = [
    ["/", "/work"],
    ["/about", "/work"],
    ["/work", "/"],
    ["/", "/contact"],
    ["/work", "/work/projet"],
    ["/work/a", "/work/b"],
    ["/", "/legal"],
  ]
  return (
    <div className="grid gap-4">
      <div ref={stageRef} className="mlab-route relative h-72 overflow-hidden rounded-card border border-line bg-ink">
        <div className="grid h-full place-content-center text-center">
          <p className="text-xs tracking-widest text-white/45 uppercase">Page {page + 1}</p>
          <p className="mt-2 font-heading text-4xl font-bold text-white">{pages[page]}</p>
        </div>
        {[0, 1, 2, 3, 4].map((index) => (
          <i key={index} className="mlab-route-panel pm-route-panel" style={{ "--p": index }} />
        ))}
      </div>
      <button type="button" onClick={play} disabled={running} className="justify-self-start rounded-control bg-accent px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
        Jouer « {p.variant} »
      </button>
      <table className="w-full text-left text-xs text-white/65">
        <caption className="sr-only">Variante choisie par la politique selon la paire de pages</caption>
        <thead>
          <tr className="text-white/45">
            <th className="py-1 font-medium">De</th>
            <th className="py-1 font-medium">Vers</th>
            <th className="py-1 font-medium">Variante (politique)</th>
          </tr>
        </thead>
        <tbody>
          {pairs.map(([from, to]) => {
            const decision = chooseTransition({ from: { path: from, locale: "fr" }, to: { path: to, locale: "fr" }, hasSharedSource: to === "/work/projet" })
            return (
              <tr key={from + to} className="border-t border-line">
                <td className="py-1.5 font-mono">{from}</td>
                <td className="py-1.5 font-mono">{to}</td>
                <td className="py-1.5">
                  {decision.variant} {decision.direction === -1 ? "(retour)" : ""}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** View Transitions: page-like swap (pm-page) + shared element (pm-morph). */
function PageTransitionDemo({ p }) {
  const [detail, setDetail] = useState(false)
  const supported = typeof document !== "undefined" && "startViewTransition" in document
  const swap = (event) => {
    const root = document.documentElement
    const previous = root.dataset.pageTransition
    root.dataset.pageTransition = p.variant
    root.style.setProperty("--vt-x", `${Math.round(event.clientX)}px`)
    root.style.setProperty("--vt-y", `${Math.round(event.clientY)}px`)
    const update = () => flushSync(() => setDetail((v) => !v))
    const restore = () => {
      if (previous) root.dataset.pageTransition = previous
      else delete root.dataset.pageTransition
    }
    if (!supported) {
      update()
      restore()
      return
    }
    document.startViewTransition(update).finished.finally(restore)
  }
  return (
    <div className="grid gap-4">
      <div className="h-80 overflow-hidden rounded-card border border-line bg-ink p-5" style={{ viewTransitionName: "mlab-page", viewTransitionClass: "pm-page" }}>
        {detail ? (
          <div className="grid gap-4 sm:grid-cols-[1.2fr_1fr]">
            <SharedElement name="mlab-cover" className="overflow-hidden rounded-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={IMAGES[0]} alt="" className="h-64 w-full object-cover" />
            </SharedElement>
            <div>
              <p className="font-heading text-3xl font-bold text-white">Étude de cas</p>
              <p className="mt-2 text-sm text-white/60">Le visuel partagé se transforme (pm-morph), la page entre ({p.variant}).</p>
            </div>
          </div>
        ) : (
          <ul className="grid grid-cols-3 gap-3">
            <li>
              <SharedElement name="mlab-cover" className="overflow-hidden rounded-control">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={IMAGES[0]} alt="" className="h-24 w-full object-cover" />
              </SharedElement>
            </li>
            {IMAGES.slice(1).map((src) => (
              <li key={src} className="overflow-hidden rounded-control">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-24 w-full object-cover" />
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="button" onClick={swap} className="justify-self-start rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white" data-testid="vt-swap">
        {detail ? "Retour à la liste" : "Ouvrir le projet"}
      </button>
      <p className={hint}>{supported ? "View Transitions API disponible." : "View Transitions API indisponible : changement instantané (amélioration progressive)."}</p>
    </div>
  )
}

function CursorDemo({ p }) {
  const states = ["view", "explore", "drag", "next", "prev", "close", "external"]
  return (
    <div className="grid gap-3 sm:grid-cols-4">
      {states.map((state) => (
        <div key={state} data-cursor={state} data-cursor-label={state === "view" ? p.label : undefined} className="grid h-24 place-items-center rounded-card border border-line bg-surface/60 font-mono text-xs text-white/70">
          data-cursor=&quot;{state}&quot;
        </div>
      ))}
      <p className={`${hint} sm:col-span-4`}>Curseur global (monté une fois par le layout, pointeur fin + mouvement autorisé). Survolez les zones.</p>
    </div>
  )
}

/* -------------------------------------------------------------- demos */

/**
 * Demo definitions keyed by registry id (app/_components/motion/registry).
 * - controls / defaults: parameters exposed in the lab (they change the props)
 * - render(p, ctx): live preview; code(p): usage code reflecting p
 * - scope "page": global or pinned effect (no side-by-side comparison)
 * - documentation: true when the entry cannot run in a preview (counted apart)
 */
export const DEMOS = {
  /* ------------------------------------------------------------ Text */
  "split-text": {
    controls: { by: select("Découpage", ["words", "chars"]), effect: select("Effet", ["rise", "blur", "fade"]), mask: toggle("Masque"), duration: range("Durée (ms)", 100, 2400, 50), stagger: range("Stagger (ms)", 0, 200, 2), delay: range("Délai (ms)", 0, 1500, 50), easing: select("Courbe", EASINGS) },
    defaults: { by: "chars", effect: "rise", mask: true, duration: 1200, stagger: 34, delay: 0, easing: "enter" },
    render: (p) => <SplitText by={p.by} effect={p.effect} mask={p.mask} trigger="load" text="Paterne Motion" duration={p.duration} stagger={p.stagger} delay={p.delay} easing={p.easing} className={`${title} uppercase`} />,
    code: (p) => `<SplitText as="h1"${a("by", p.by)}${a("effect", p.effect)}${a("mask", p.mask)} trigger="load"${a("duration", p.duration)}${a("stagger", p.stagger)}${a("delay", p.delay)}${a("easing", p.easing)}>\n  Paterne Motion\n</SplitText>`,
  },
  "masked-text": {
    controls: { duration: range("Durée (ms)", 100, 2400, 50), stagger: range("Stagger (ms)", 0, 200, 2), delay: range("Délai (ms)", 0, 1500, 50), easing: select("Courbe", EASINGS) },
    defaults: { duration: 950, stagger: 60, delay: 0, easing: "enter" },
    render: (p) => <MaskedText as="h2" text="Construire des solutions utiles." duration={p.duration} stagger={p.stagger} delay={p.delay} easing={p.easing} className={title} />,
    code: (p) => `<MaskedText as="h2"${a("duration", p.duration)}${a("stagger", p.stagger)}${a("delay", p.delay)}${a("easing", p.easing)}>\n  Construire des solutions utiles.\n</MaskedText>`,
  },
  "rolling-text": {
    controls: { labels: text("Libellés (virgules)") },
    defaults: { labels: "Réalisations, Expertise, Contact" },
    render: (p) => (
      <div className="flex flex-wrap gap-8 text-2xl font-semibold text-white">
        {list(p.labels).map((label) => (
          <a key={label} href="#lab" className="inline-flex">
            <RollingText>{label}</RollingText>
          </a>
        ))}
      </div>
    ),
    code: (p) => list(p.labels).map((label) => `<a href="#">\n  <RollingText>${label}</RollingText>\n</a>`).join("\n"),
  },
  "rotating-text": {
    controls: { interval: range("Intervalle (ms)", 800, 5000, 100), items: text("Expressions (virgules)") },
    defaults: { interval: 2600, items: "des applications métier, des API, des plateformes SaaS" },
    render: (p) => (
      <p className="font-heading text-3xl font-semibold text-white">
        Je construis <RotatingText items={list(p.items)} interval={p.interval} className="text-accent-light" />
      </p>
    ),
    code: (p) => `<RotatingText items={${JSON.stringify(list(p.items))}}${a("interval", p.interval)} />`,
  },
  "text-scramble": {
    controls: { duration: range("Durée (ms)", 100, 3000, 50), text: text("Texte") },
    defaults: { duration: 700, text: "Déploiement terminé en production." },
    render: (p) => <TextScramble text={p.text} duration={p.duration} className="font-mono text-2xl text-accent-light" />,
    code: (p) => `<TextScramble${a("text", p.text)}${a("duration", p.duration)} />`,
  },
  "animated-counter": {
    controls: { value: range("Valeur réelle", 1, 5000), duration: range("Durée (ms)", 200, 4000, 50), locale: select("Locale", ["fr-FR", "en-US"]) },
    defaults: { value: 1200, duration: 1100, locale: "fr-FR" },
    render: (p) => <AnimatedCounter value={p.value} duration={p.duration} locale={p.locale} className="font-heading text-7xl font-extrabold text-white" />,
    code: (p) => `<AnimatedCounter${a("value", p.value)}${a("duration", p.duration)}${a("locale", p.locale)} />`,
  },
  "velocity-marquee": {
    controls: { speed: range("Vitesse (px/s)", 0, 300, 5), boost: range("Boost (px/s)", 0, 2000, 50), skew: range("Inclinaison (°)", 0, 20), direction: select("Sens", ["1", "-1"]), followDirection: toggle("Suit le sens du scroll"), pauseOnHover: toggle("Pause au survol") },
    defaults: { speed: 60, boost: 900, skew: 6, direction: "1", followDirection: true, pauseOnHover: true },
    render: (p) => (
      <>
        <VelocityMarquee speed={p.speed} boost={p.boost} skew={p.skew} direction={Number(p.direction)} followDirection={p.followDirection} pauseOnHover={p.pauseOnHover} itemClassName="font-heading text-5xl font-bold whitespace-nowrap text-white/85">
          {["Next.js", "NestJS", "PostgreSQL", "Docker", "Prisma", "GSAP"].map((name) => (
            <span key={name}>{name}</span>
          ))}
        </VelocityMarquee>
        <p className={hint}>Faites défiler la page : la vitesse augmente, remonter inverse le sens.</p>
      </>
    ),
    code: (p) => `<VelocityMarquee${a("speed", p.speed)}${a("boost", p.boost)}${a("skew", p.skew)}${a("direction", Number(p.direction))}${a("followDirection", p.followDirection)}${a("pauseOnHover", p.pauseOnHover)}>\n  <span>Next.js</span>\n  <span>NestJS</span>\n</VelocityMarquee>`,
  },
  "scroll-text-fill": {
    controls: { variant: select("Variante", ["words", "stroke", "mask"]), start: range("Début (0–1)", 0, 0.9, 0.05), end: range("Fin (0–1)", 0.1, 1, 0.05) },
    defaults: { variant: "words", start: 0.15, end: 0.6 },
    tall: true,
    render: (p) => (
      <div className="grid min-h-[120vh] content-center">
        <ScrollTextFill text="Chaque mot se remplit pendant que la phrase traverse l'écran." variant={p.variant} start={p.start} end={p.end} className={title} />
        <p className={hint}>Faites défiler la page : la progression suit le passage du texte dans le viewport.</p>
      </div>
    ),
    code: (p) => `<ScrollTextFill text="…"${a("variant", p.variant)}${a("start", p.start)}${a("end", p.end)} />`,
  },
  "text-wave": {
    controls: { amplitude: range("Amplitude (em)", 0.05, 1, 0.05), duration: range("Période (ms)", 400, 4000, 100), stagger: range("Stagger (ms)", 0, 200, 5), trigger: select("Déclencheur", ["loop", "hover"]) },
    defaults: { amplitude: 0.25, duration: 1600, stagger: 60, trigger: "loop" },
    render: (p) => <TextWave text="Disponible pour un projet" amplitude={p.amplitude} duration={p.duration} stagger={p.stagger} trigger={p.trigger} className={title} />,
    code: (p) => `<TextWave text="Disponible pour un projet"${a("amplitude", p.amplitude)}${a("duration", p.duration)}${a("stagger", p.stagger)}${a("trigger", p.trigger)} />`,
  },
  "character-displacement": {
    controls: { radius: range("Rayon (px)", 40, 320, 10), strength: range("Force (px)", 4, 80, 2), rotate: range("Rotation (°)", 0, 45), follow: range("Retour (0–1)", 0.04, 0.5, 0.02) },
    defaults: { radius: 120, strength: 28, rotate: 12, follow: 0.15 },
    render: (p) => (
      <>
        <CharacterDisplacement text="Creative Frontend" radius={p.radius} strength={p.strength} rotate={p.rotate} follow={p.follow} className={`${title} py-8 text-center sm:text-7xl`} />
        <p className={hint}>Passez la souris sur les lettres (désactivé au tactile et en reduced motion).</p>
      </>
    ),
    code: (p) => `<CharacterDisplacement text="Creative Frontend"${a("radius", p.radius)}${a("strength", p.strength)}${a("rotate", p.rotate)}${a("follow", p.follow)} />`,
  },

  /* ---------------------------------------------------------- Scroll */
  "scroll-reveal": {
    controls: { variant: select("Variante", ["fade", "fade-up", "fade-down", "fade-left", "fade-right", "scale", "blur", "mask", "clip", "image"]), intensity: select("Intensité", ["subtle", "normal", "strong"]), duration: range("Durée (ms)", 100, 2400, 50), delay: range("Délai (ms)", 0, 1500, 50), easing: select("Courbe", EASINGS), repeat: toggle("Rejouer à chaque entrée") },
    defaults: { variant: "fade-up", intensity: "normal", duration: 720, delay: 0, easing: "enter", repeat: false },
    render: (p) => (
      <ul className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <ScrollReveal key={i} as="li" index={i} variant={p.variant} intensity={p.intensity} duration={p.duration} delay={p.delay} easing={p.easing} repeat={p.repeat} className="h-32 overflow-hidden rounded-card border border-line bg-linear-to-br from-institutional/60 to-surface" style={{ "--reveal-radius": "1rem" }}>
            <span className="block p-4 font-heading text-white">{String(i + 1).padStart(2, "0")}</span>
          </ScrollReveal>
        ))}
      </ul>
    ),
    code: (p) => `<ScrollReveal${a("variant", p.variant)}${a("intensity", p.intensity)}${a("duration", p.duration)}${a("delay", p.delay)}${a("easing", p.easing)}${a("repeat", p.repeat || undefined)} index={i}>\n  …\n</ScrollReveal>`,
  },
  "scroll-scene": {
    controls: { mode: select("Mode", ["through", "exit"]), rotate: range("Rotation à 100 % (°)", 0, 360, 10) },
    defaults: { mode: "through", rotate: 180 },
    render: (p) => (
      <ScrollScene mode={p.mode} className="grid gap-4">
        <div className="h-3 overflow-hidden rounded-full bg-white/10">
          <div className="h-full origin-left rounded-full bg-accent-light" style={{ transform: "scaleX(var(--progress))" }} />
        </div>
        <div className="mx-auto h-28 w-28 rounded-card bg-accent" style={{ transform: `rotate(calc(var(--progress) * ${p.rotate}deg))` }} />
        <p className={hint}>Faites défiler : la barre et le carré lisent --progress (0 → 1), écrit une fois par image.</p>
      </ScrollScene>
    ),
    code: (p) => `<ScrollScene${a("mode", p.mode)}>\n  <div style={{ transform: "rotate(calc(var(--progress) * ${p.rotate}deg))" }} />\n</ScrollScene>`,
  },
  parallax: {
    controls: { range: range("Amplitude (px)", 0, 300, 10) },
    defaults: { range: 120 },
    tall: true,
    render: (p) => (
      <div className="relative grid min-h-[90vh] grid-cols-3 items-center gap-4">
        {[1, 0.5, -0.5].map((factor) => (
          <Parallax key={factor} range={Math.round(p.range * factor)}>
            <div className="grid h-40 place-items-center rounded-card border border-line bg-surface/70 font-mono text-xs text-white/70">range={Math.round(p.range * factor)}</div>
          </Parallax>
        ))}
        <p className={`${hint} col-span-3`}>Faites défiler ; amplitude multipliée par --pm-parallax du profil (0 en professional / minimal).</p>
      </div>
    ),
    code: (p) => `<Parallax${a("range", p.range)}>\n  <img … />\n</Parallax>`,
  },
  "sticky-story": {
    controls: { steps: range("Étapes", 2, 5) },
    defaults: { steps: 3 },
    scope: "page",
    render: (p) => {
      const steps = ["Analyser", "Concevoir", "Construire", "Déployer", "Accompagner"].slice(0, p.steps)
      return (
        <StickyStory className="grid gap-8 md:grid-cols-2">
          <div data-story-panel="" className="md:sticky md:top-28 md:self-start">
            {steps.map((step, i) => (
              <div key={step} data-active={i === 0 ? "" : undefined} className="grid h-56 place-items-center rounded-card bg-institutional/60 font-heading text-5xl font-bold text-white">
                {String(i + 1).padStart(2, "0")}
              </div>
            ))}
          </div>
          <ol className="grid gap-[40vh] py-[20vh]">
            {steps.map((step) => (
              <li key={step} data-story-step="" className="rounded-card border border-line p-5 text-white data-active:border-accent-light">
                <p className="font-heading text-2xl font-semibold">{step}</p>
                <p className="mt-1 text-sm text-white/60">L&apos;étape au centre du viewport devient active.</p>
              </li>
            ))}
          </ol>
        </StickyStory>
      )
    },
    code: (p) => `<StickyStory>\n  <div data-story-panel>{/* ${p.steps} panneaux */}</div>\n  <ol>{steps.map((s) => <li data-story-step key={s}>{s}</li>)}</ol>\n</StickyStory>`,
  },
  "tone-shift": {
    controls: { fallback: select("Ton par défaut", ["ink", "deep", "surface", "paper"]) },
    defaults: { fallback: "ink" },
    scope: "page",
    render: (p) => (
      <div className="grid gap-4">
        <ToneShift fallback={p.fallback} />
        {["deep", "surface", "paper"].map((tone) => (
          <section key={tone} data-tone={tone} className="grid min-h-[70vh] place-items-center rounded-card border border-dashed border-white/20 font-mono text-sm text-white/70">
            data-tone=&quot;{tone}&quot;
          </section>
        ))}
        <p className={hint}>Faites défiler : &lt;html data-tone&gt; suit la section au centre ; les couleurs sont celles de l&apos;application (body.site).</p>
      </div>
    ),
    code: (p) => `<ToneShift${a("fallback", p.fallback)} />\n<section data-tone="deep">…</section>\n<section data-tone="paper">…</section>`,
  },
  "velocity-skew": {
    controls: { mode: select("Effet", ["skew", "stretch"]) },
    defaults: { mode: "skew" },
    render: (p) => <VelocityProbe mode={p.mode} />,
    code: (p) => `useEffect(() => trackVelocity(), [])\n\n<h2 data-velocity="${p.mode}">Vitesse de scroll</h2>`,
  },
  "smooth-scroll": {
    documentation: true,
    scope: "page",
    controls: {},
    defaults: {},
    render: () => <SmoothScrollStatus />,
    code: () => `<MotionProvider profile="showcase">\n  <SmoothScroll lerp={0.11} wheelMultiplier={1} />\n  {children}\n</MotionProvider>`,
  },

  /* ------------------------------------------------------ Navigation */
  "scroll-progress": {
    controls: {},
    defaults: {},
    scope: "page",
    render: () => (
      <div>
        <ScrollProgress />
        <p className="text-sm text-white/70">Barre fixe de 2 px en haut de la fenêtre : faites défiler la page.</p>
      </div>
    ),
    code: () => `<ScrollProgress />`,
  },
  "scroll-spy": {
    controls: { sections: range("Sections", 2, 5) },
    defaults: { sections: 3 },
    scope: "page",
    render: (p) => {
      const ids = Array.from({ length: p.sections }, (_, i) => `mlab-spy-${i + 1}`)
      return (
        <div className="grid gap-6 md:grid-cols-[180px_1fr]">
          <ScrollSpy className="md:sticky md:top-28 md:self-start">
            <nav aria-label="Sommaire de démonstration" className="grid gap-1 text-sm">
              {ids.map((id, i) => (
                <a key={id} href={`#${id}`} className="rounded-control px-3 py-2 text-white/60 aria-[current=location]:bg-white/10 aria-[current=location]:text-white">
                  Section {i + 1}
                </a>
              ))}
            </nav>
          </ScrollSpy>
          <div className="grid gap-6">
            {ids.map((id, i) => (
              <section key={id} id={id} className="grid min-h-[60vh] place-items-center rounded-card border border-line font-heading text-3xl text-white/80">
                Section {i + 1}
              </section>
            ))}
          </div>
        </div>
      )
    },
    code: (p) => `<ScrollSpy>\n  <nav>\n${Array.from({ length: p.sections }, (_, i) => `    <a href="#s${i + 1}">Section ${i + 1}</a>`).join("\n")}\n  </nav>\n</ScrollSpy>`,
  },
  "circle-menu": {
    controls: { origin: select("Origine du cercle", ["droite", "gauche"]), items: range("Liens", 2, 4) },
    defaults: { origin: "droite", items: 4 },
    render: (p) => <MenuDemo p={p} />,
    code: (p) => `<nav className="pm-menu" data-open={open || undefined} style={{ "--menu-x": "${p.origin === "droite" ? "calc(100% - 2.5rem)" : "2.5rem"}", "--menu-y": "2rem" }}>\n  <a data-menu-item style={{ "--i": 0 }}>Accueil</a>\n</nav>`,
  },
  "burger-morph": {
    controls: { scale: range("Échelle", 0.6, 3, 0.1), color: color("Couleur") },
    defaults: { scale: 1.6, color: "#ffffff" },
    render: (p) => <BurgerDemo p={p} />,
    code: (p) => `<button aria-expanded={open} style={{ color: "${p.color}" }}>\n  <span className="pm-burger" style={{ scale: ${p.scale} }}><span /><span /><span /></span>\n</button>`,
  },

  /* ---------------------------------------------------------- Scenes */
  "scroll-sequence": {
    controls: { mode: select("Mode", ["manual", "scroll"]), duration: range("Durée de lecture (s)", 1, 10, 0.5), length: range("Longueur (vh)", 60, 240, 10), scrub: range("Scrub", 0, 2, 0.1), stagger: range("Stagger (fraction)", 0, 0.15, 0.01), distance: range("Distance cartes (px)", 0, 200, 10), ease: select("Ease GSAP", ["power2.inOut", "power3.out", "expo.out", "none"]) },
    defaults: { mode: "manual", duration: 4, length: 120, scrub: 0.6, stagger: 0.05, distance: 80, ease: "power2.inOut" },
    scope: "page",
    replayless: true,
    render: (p) => <TimelineInspector p={p} />,
    code: (p) => inspectorCode(p),
  },
  "stacked-cards": {
    controls: { depth: range("Profondeur (échelle/niveau)", 0, 0.2, 0.01), tilt: range("Inclinaison (°)", 0, 20), count: range("Cartes", 2, 5) },
    defaults: { depth: 0.06, tilt: 6, count: 4 },
    scope: "page",
    render: (p) => (
      <StackedCards depth={p.depth} tilt={p.tilt}>
        {Array.from({ length: p.count }, (_, i) => (
          <li key={i} data-stack-item="" style={{ "--i": i }}>
            <article data-stack-card="" className="grid h-72 content-end rounded-card border border-line bg-linear-to-br from-institutional to-surface p-6 text-white">
              <p className="font-mono text-xs text-white/60">0{i + 1}</p>
              <p className="font-heading text-3xl font-bold">Carte {i + 1}</p>
            </article>
          </li>
        ))}
      </StackedCards>
    ),
    code: (p) => `<StackedCards${a("depth", p.depth)}${a("tilt", p.tilt)}>\n  <li data-stack-item style={{ "--i": 0 }}>\n    <article data-stack-card>…</article>\n  </li>\n</StackedCards>`,
  },
  "horizontal-gallery": {
    controls: { items: range("Diapositives", 3, 8), parallax: range("Parallaxe interne (px)", 0, 160, 10) },
    defaults: { items: 5, parallax: 60 },
    scope: "page",
    render: (p) => (
      <HorizontalGallery label="Galerie de démonstration" className="grid content-center gap-6 py-10" header={<p className="font-heading text-2xl text-white">Galerie horizontale</p>}>
        {Array.from({ length: p.items }, (_, i) => (
          <li key={i} data-gallery-item="" className="w-[70vw] max-w-xl overflow-hidden rounded-card border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMAGES[i % IMAGES.length]} alt="" data-gallery-parallax={p.parallax} className="h-72 w-[115%] max-w-none object-cover" />
          </li>
        ))}
      </HorizontalGallery>
    ),
    code: (p) => `<HorizontalGallery label="Projets">\n  <li data-gallery-item>\n    <img data-gallery-parallax="${p.parallax}" … />\n  </li>\n</HorizontalGallery>`,
  },

  /* ---------------------------------------------------------- Images */
  "hover-image-preview": {
    controls: { width: range("Largeur (px)", 160, 520, 10), follow: range("Suivi (0–1)", 0.04, 0.6, 0.02) },
    defaults: { width: 320, follow: 0.16 },
    render: (p) => (
      <HoverImagePreview width={p.width} follow={p.follow}>
        <ul className="divide-y divide-line border-y border-line">
          {["Portfolio", "Post-it", "Portrait"].map((label, i) => (
            <li key={label} data-preview={IMAGES[i]} className="flex justify-between py-5 font-heading text-2xl text-white">
              {label} <span className="font-mono text-xs text-white/50">0{i + 1}</span>
            </li>
          ))}
        </ul>
      </HoverImagePreview>
    ),
    code: (p) => `<HoverImagePreview${a("width", p.width)}${a("follow", p.follow)}>\n  <ul>\n    <li data-preview="/projects/portfolio.png">Portfolio</li>\n  </ul>\n</HoverImagePreview>`,
  },
  "image-trail": {
    controls: { max: range("Miniatures max.", 1, 16), lifetime: range("Durée de vie (ms)", 200, 3000, 50), distance: range("Distance min. (px)", 10, 240, 5), size: range("Taille (px)", 60, 320, 10), rotate: range("Rotation max. (°)", 0, 30) },
    defaults: { max: 8, lifetime: 900, distance: 80, size: 160, rotate: 8 },
    render: (p) => (
      <ImageTrail images={IMAGES} max={p.max} lifetime={p.lifetime} distance={p.distance} size={p.size} rotate={p.rotate} className="grid h-96 place-items-center rounded-card border border-line bg-surface/40">
        <p className="pointer-events-none font-heading text-3xl font-bold text-white/80">Déplacez la souris ici</p>
      </ImageTrail>
    ),
    code: (p) => `<ImageTrail images={${JSON.stringify(IMAGES)}}${a("max", p.max)}${a("lifetime", p.lifetime)}${a("distance", p.distance)}${a("size", p.size)}${a("rotate", p.rotate)}>\n  <h2>Déplacez la souris ici</h2>\n</ImageTrail>`,
  },
  "image-slice-reveal": {
    controls: { slices: range("Bandes", 2, 12), direction: select("Direction", ["up", "down", "left", "right"]), duration: range("Durée (ms)", 200, 2400, 50), stagger: range("Stagger (ms)", 0, 300, 10), trigger: select("Déclencheur", ["view", "load"]) },
    defaults: { slices: 5, direction: "up", duration: 900, stagger: 80, trigger: "view" },
    render: (p) => <ImageSliceReveal src={IMAGES[0]} alt="Capture du portfolio" slices={p.slices} direction={p.direction} duration={p.duration} stagger={p.stagger} trigger={p.trigger} className="aspect-video w-full rounded-card" />,
    code: (p) => `<ImageSliceReveal src="${IMAGES[0]}" alt="…"${a("slices", p.slices)}${a("direction", p.direction)}${a("duration", p.duration)}${a("stagger", p.stagger)}${a("trigger", p.trigger)} className="aspect-video" />`,
  },

  /* ----------------------------------------------------------- WebGL */
  "shader-background": {
    controls: { preset: select("Preset", ["blueprint", "aurora", "ripple-grid"]), intensity: range("Intensité", 0, 1, 0.05), resolution: range("Résolution", 0.25, 1, 0.05), c1: color("Couleur profonde"), c2: color("Couleur moyenne"), c3: color("Accent") },
    defaults: { preset: "blueprint", intensity: 1, resolution: 0.6, c1: "#09131e", c2: "#133a7c", c3: "#7cb2ff" },
    render: (p) => (
      <div className="relative h-96 overflow-hidden rounded-card">
        <ShaderBackground preset={p.preset} intensity={p.intensity} resolution={p.resolution} colors={[p.c1, p.c2, p.c3]} fallbackClassName="bg-linear-to-br from-[#09131e] to-[#133a7c]" />
        <p className="relative p-6 font-heading text-3xl font-bold text-white">Fond WebGL vivant</p>
      </div>
    ),
    code: (p) => `<ShaderBackground${a("preset", p.preset)}${a("intensity", p.intensity)}${a("resolution", p.resolution)} colors={${JSON.stringify([p.c1, p.c2, p.c3])}} fallbackClassName="bg-gradient-to-br from-slate-900" />`,
  },
  "liquid-image": {
    controls: { intensity: range("Intensité", 0, 2, 0.1), duration: range("Durée de fusion (ms)", 200, 3000, 50), mode: select("Transition", ["survol", "contrôlée"]), showNext: toggle("Afficher la seconde image (contrôlée)") },
    defaults: { intensity: 1, duration: 900, mode: "survol", showNext: false },
    render: (p) => (
      <>
        <LiquidImage src={IMAGES[0]} nextSrc={IMAGES[1]} alt="Capture du portfolio" intensity={p.intensity} duration={p.duration} showNext={p.mode === "contrôlée" ? p.showNext : undefined} className="aspect-video w-full rounded-card" />
        <p className={hint}>Survol : ondulation + décalage RGB selon la vitesse du pointeur ; repli &lt;img&gt; sans WebGL / en reduced motion.</p>
      </>
    ),
    code: (p) => `<LiquidImage src="${IMAGES[0]}" nextSrc="${IMAGES[1]}" alt="…"${a("intensity", p.intensity)}${a("duration", p.duration)}${p.mode === "contrôlée" ? a("showNext", p.showNext ? true : false) : ""} className="aspect-video" />`,
  },

  /* ---------------------------------------------------- Interactions */
  "magnetic-button": {
    controls: { strength: range("Force (0–1)", 0, 1, 0.05), radius: range("Rayon (px)", 40, 320, 10) },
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
    code: (p) => `<MagneticButton${a("strength", p.strength)}${a("radius", p.radius)}>\n  <a href="/contact"><span data-magnetic-inner>Me contacter</span></a>\n</MagneticButton>`,
  },
  "spotlight-card": {
    controls: { size: range("Taille de la lumière (px)", 120, 800, 20), color: color("Couleur") },
    defaults: { size: 420, color: "#7cb2ff" },
    render: (p) => (
      <SpotlightCard size={p.size} color={`${p.color}26`} borderColor={p.color} className="rounded-card border border-line bg-surface/60 p-10">
        <p className="font-heading text-2xl font-semibold text-white">Survolez cette carte</p>
        <p className="mt-2 text-white/60">Variables CSS, aucun rendu React par mouvement.</p>
      </SpotlightCard>
    ),
    code: (p) => `<SpotlightCard${a("size", p.size)}${a("color", `${p.color}26`)}${a("borderColor", p.color)} className="rounded-xl border">\n  …\n</SpotlightCard>`,
  },
  "custom-cursor": {
    controls: { label: text("Libellé de l'état view") },
    defaults: { label: "Voir" },
    render: (p) => <CursorDemo p={p} />,
    code: (p) => `<CustomCursor />\n<a href="/work/projet" data-cursor="view" data-cursor-label="${p.label}">…</a>\n<div data-cursor="drag">…</div>`,
  },
  "border-beam": {
    controls: { variant: select("Variante", ["beam", "conic", "sweep"]), duration: range("Durée d'un tour (ms)", 1000, 12000, 250), color: color("Couleur"), active: select("Actif", ["always", "hover"]) },
    defaults: { variant: "beam", duration: 6000, color: "#7cb2ff", active: "always" },
    render: (p) => (
      <BorderBeam variant={p.variant} duration={p.duration} color={p.color} active={p.active} className="mx-auto max-w-md rounded-card border border-line bg-surface/70 p-8">
        <p className="font-heading text-2xl font-semibold text-white">Bordure lumineuse</p>
        <p className="mt-2 text-sm text-white/60">CSS seul (@property --pm-angle).</p>
      </BorderBeam>
    ),
    code: (p) => `<BorderBeam${a("variant", p.variant)}${a("duration", p.duration)}${a("color", p.color)}${a("active", p.active)} className="rounded-xl">\n  …\n</BorderBeam>`,
  },
  "press-feedback": {
    controls: {},
    defaults: {},
    render: () => (
      <div className="flex flex-wrap gap-4">
        <button type="button" className="pm-press rounded-full bg-accent px-6 py-3 font-semibold text-white">
          Valider
        </button>
        <button type="button" className="pm-press rounded-full border border-white/20 px-6 py-3 text-white">
          Annuler
        </button>
        <p className={`${hint} w-full`}>Cliquez et maintenez : léger enfoncement (scale), y compris au tactile.</p>
      </div>
    ),
    code: () => `<button className="pm-press">Valider</button>`,
  },

  /* -------------------------------------------------------------- 3D */
  "pointer-tilt": {
    controls: { tilt: range("Rotation max. (°)", 0, 20), inertia: range("Inertie (0–1)", 0.02, 0.6, 0.02), perspective: range("Perspective (px)", 400, 3000, 100), intensity: range("Intensité (0–1)", 0, 1, 0.05) },
    defaults: { tilt: 6, inertia: 0.12, perspective: 1600, intensity: 1 },
    render: (p) => (
      <PointerTilt minWidth={0} maxRotateX={p.tilt} maxRotateY={p.tilt} inertia={p.inertia} perspective={p.perspective} intensity={p.intensity}>
        <div className="relative mx-auto aspect-video max-w-xl">
          <div className="tilt-layer absolute inset-0 rounded-card border border-line bg-surface" style={{ "--depth": 6 }} />
          <div className="tilt-layer absolute inset-[18%] rounded-card border border-accent/40 bg-institutional/50" style={{ "--depth": 18 }} />
          <div className="tilt-layer absolute inset-[38%] rounded-full bg-accent" style={{ "--depth": 32 }} />
        </div>
      </PointerTilt>
    ),
    code: (p) => `<PointerTilt${a("maxRotateX", p.tilt)}${a("maxRotateY", p.tilt)}${a("inertia", p.inertia)}${a("perspective", p.perspective)}${a("intensity", p.intensity)}>\n  <div className="tilt-layer" style={{ "--depth": 14 }}>…</div>\n</PointerTilt>`,
  },
  "holographic-card": {
    controls: { maxTilt: range("Inclinaison max. (°)", 0, 30), glare: range("Reflet (0–1)", 0, 1, 0.05), foil: toggle("Film irisé"), follow: range("Inertie (0–1)", 0.04, 0.5, 0.02) },
    defaults: { maxTilt: 14, glare: 0.35, foil: true, follow: 0.12 },
    render: (p) => (
      <div className="flex justify-center py-6">
        <HolographicCard maxTilt={p.maxTilt} glare={p.glare} foil={p.foil} follow={p.follow} className="w-72 rounded-card">
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMAGES[2]} alt="" data-holo-depth="30" className="h-64 w-full object-cover" />
            <p className="p-4 font-heading text-lg font-semibold text-white" data-holo-depth="50">
              Carte holographique
            </p>
          </div>
        </HolographicCard>
      </div>
    ),
    code: (p) => `<HolographicCard${a("maxTilt", p.maxTilt)}${a("glare", p.glare)}${a("foil", p.foil)}${a("follow", p.follow)}>\n  <img data-holo-depth="30" … />\n</HolographicCard>`,
  },
  "pin-3d": {
    controls: { tilt: range("Bascule (°)", 0, 70), label: text("Étiquette") },
    defaults: { tilt: 40, label: "Voir le projet" },
    render: (p) => (
      <div className="flex justify-center py-16">
        <Pin3D label={p.label} tilt={p.tilt} className="w-80">
          <a href="#lab" className="block overflow-hidden rounded-card border border-line bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={IMAGES[1]} alt="" className="h-44 w-full object-cover" />
            <span className="block p-4 font-heading text-white">Post-it</span>
          </a>
        </Pin3D>
      </div>
    ),
    code: (p) => `<Pin3D${a("label", p.label)}${a("tilt", p.tilt)}>\n  <a href="/work/projet">…</a>\n</Pin3D>`,
  },

  /* ----------------------------------------------------- Transitions */
  "intro-sequence": {
    controls: { variant: select("Variante", ["classic", "layers"]), layers: range("Couches", 1, 3), label: text("Libellé") },
    defaults: { variant: "layers", layers: 2, label: "" },
    scope: "page",
    replayless: true,
    render: (p) => <IntroDemo p={p} />,
    code: (p) => `<IntroSequence${a("variant", p.variant)}${a("layers", p.layers)}${p.label ? a("label", p.label) : ""} mark={<Logo className="pm-intro-mark" />} />`,
  },
  "route-transition": {
    controls: {
      variant: select("Variante", [...TRANSITION_VARIANTS]),
      direction: select("Direction", ["1", "-1"]),
      speed: range("Facteur de durée", 0.45, 1.5, 0.05),
    },
    defaults: { variant: "curtain", direction: "1", speed: 1.1 },
    scope: "page",
    render: (p) => <RouteTransitionDemo p={p} />,
    code: (p) =>
      `// Layout (reste monté) :\n<TransitionProvider labels={labels} mark={<Monogram />}>…</TransitionProvider>\n\n// Variante imposée sur un lien :\n<TransitionLink href="/work"${a("transition", p.variant)}${Number(p.direction) === -1 ? " direction={-1}" : ""}>Réalisations</TransitionLink>\n\n// Navigation programmatique :\nconst { navigate } = usePageTransition()\nnavigate("/work", { variant: "${p.variant}" })`,
  },
  "page-transition": {
    controls: { variant: select("Variante", ["fade", "circle"]) },
    defaults: { variant: "circle" },
    scope: "page",
    render: (p) => <PageTransitionDemo p={p} />,
    code: (p) => `// layout\n<PageTransition${a("variant", p.variant)}>{children}</PageTransition>\n\n// pages\n<SharedElement name="project-cover"><img … /></SharedElement>`,
  },

  /* -------------------------------------------------------- Feedback */
  "success-check": {
    controls: { size: range("Taille (px)", 16, 96, 2) },
    defaults: { size: 28 },
    render: (p) => <SuccessDemo p={p} />,
    code: (p) => `<p role="status"><SuccessCheck${a("size", p.size)} /> Message envoyé.</p>`,
  },
  presence: {
    controls: { kind: select("Animation", ["pop", "shake", "défaut"]) },
    defaults: { kind: "pop" },
    render: (p) => <PresenceDemo p={p} />,
    code: (p) => `{message && <p role="status" data-presence="${p.kind === "défaut" ? "" : p.kind}">{message}</p>}`,
  },

  /* ----------------------------------------------------- Backgrounds */
  "aurora-background": {
    controls: { speed: range("Cycle (s)", 4, 60), blur: range("Flou (px)", 0, 140, 5), opacity: range("Opacité", 0.1, 1, 0.05), c1: color("Couleur A"), c2: color("Couleur B"), c3: color("Couleur C") },
    defaults: { speed: 18, blur: 60, opacity: 0.6, c1: "#133a7c", c2: "#7cb2ff", c3: "#2dd4bf" },
    render: (p) => (
      <div className="relative h-96 overflow-hidden rounded-card bg-ink">
        <AuroraBackground speed={p.speed} blur={p.blur} opacity={p.opacity} colors={[p.c1, p.c2, p.c3]} />
        <p className="relative p-6 font-heading text-3xl font-bold text-white">Aurora (CSS seul)</p>
      </div>
    ),
    code: (p) => `<div className="relative">\n  <AuroraBackground${a("speed", p.speed)}${a("blur", p.blur)}${a("opacity", p.opacity)} colors={${JSON.stringify([p.c1, p.c2, p.c3])}} />\n</div>`,
  },

  /* ---------------------------------------------------------- Canvas */
  "particle-field": {
    controls: { count: range("Particules (palier high)", 10, 200, 5), linkDistance: range("Liaison (px)", 0, 240, 10), speed: range("Vitesse (px/frame)", 0, 2, 0.05), repulsion: range("Répulsion (px)", 0, 240, 10), dotSize: range("Taille (px)", 0.5, 5, 0.1), color: color("Couleur") },
    defaults: { count: 70, linkDistance: 120, speed: 0.35, repulsion: 100, dotSize: 1.6, color: "#7cb2ff" },
    render: (p) => (
      <div className="relative h-96 overflow-hidden rounded-card border border-line bg-ink">
        <ParticleField count={p.count} linkDistance={p.linkDistance} speed={p.speed} repulsion={p.repulsion} dotSize={p.dotSize} color={p.color} />
      </div>
    ),
    code: (p) => `<div className="relative h-96">\n  <ParticleField${a("count", p.count)}${a("linkDistance", p.linkDistance)}${a("speed", p.speed)}${a("repulsion", p.repulsion)}${a("dotSize", p.dotSize)}${a("color", p.color)} />\n</div>`,
  },

  /* ------------------------------------------------- Creative Coding */
  "flow-field": {
    controls: { agents: range("Agents (palier high)", 20, 800, 10), speed: range("Vitesse (px/frame)", 0.2, 4, 0.1), scale: range("Fréquence du champ", 0.001, 0.02, 0.001), fade: range("Effacement", 0.01, 0.3, 0.01), color: color("Couleur") },
    defaults: { agents: 260, speed: 1.2, scale: 0.004, fade: 0.05, color: "#7cb2ff" },
    render: (p) => (
      <div className="relative h-96 overflow-hidden rounded-card border border-line">
        <FlowField agents={p.agents} speed={p.speed} scale={p.scale} fade={p.fade} color={p.color} />
      </div>
    ),
    code: (p) => `<div className="relative h-96">\n  <FlowField${a("agents", p.agents)}${a("speed", p.speed)}${a("scale", p.scale)}${a("fade", p.fade)}${a("color", p.color)} />\n</div>`,
  },

  /* ------------------------------------------------------------- SVG */
  "animated-svg": {
    controls: { pathLength: range("Longueur de tracé", 600, 4000, 100), stroke: range("Épaisseur", 1, 12) },
    defaults: { pathLength: 2400, stroke: 4 },
    render: (p) => (
      <AnimatedSVG viewBox="0 0 618 768" className="mx-auto h-56 text-accent" pathLength={p.pathLength} stroke={p.stroke}>
        <MonogramShapes />
      </AnimatedSVG>
    ),
    code: (p) => `<AnimatedSVG viewBox="0 0 618 768"${a("pathLength", p.pathLength)}${a("stroke", p.stroke)}>\n  <polygon points="…" style={{ "--pi": 0 }} />\n</AnimatedSVG>`,
  },

  /* ---------------------------------------------------------- Layout */
  "infinite-marquee": {
    controls: { speed: range("Vitesse (s / boucle)", 8, 80, 2), reverse: toggle("Sens inverse"), pauseOnHover: toggle("Pause au survol"), fade: range("Fondu des bords (%)", 0, 30), gap: select("Espacement", ["1rem", "2rem", "4rem"]) },
    defaults: { speed: 30, reverse: false, pauseOnHover: true, fade: 12, gap: "2rem" },
    render: (p) => (
      <InfiniteMarquee speed={p.speed} reverse={p.reverse} pauseOnHover={p.pauseOnHover} fade={p.fade} gap={p.gap} label="Technologies">
        {["Next.js", "NestJS", "PostgreSQL", "Docker", "Nginx", "Prisma"].map((name) => (
          <li key={name} className="font-heading text-4xl font-bold whitespace-nowrap text-white/80">
            {name}
          </li>
        ))}
      </InfiniteMarquee>
    ),
    code: (p) => `<InfiniteMarquee${a("speed", p.speed)}${a("reverse", p.reverse || undefined)}${a("pauseOnHover", p.pauseOnHover)}${a("fade", p.fade)}${a("gap", p.gap)} label="Technologies">\n  {items.map((item) => <li key={item}>{item}</li>)}\n</InfiniteMarquee>`,
  },
  "reveal-children": {
    controls: { count: range("Éléments", 2, 12), duration: range("Durée (ms)", 100, 2000, 50) },
    defaults: { count: 6, duration: 720 },
    render: (p) => (
      <ul data-reveal-children="" className="grid grid-cols-2 gap-3 sm:grid-cols-3" style={{ "--reveal-duration": `${p.duration}ms` }}>
        {Array.from({ length: p.count }, (_, i) => (
          <li key={i} style={{ "--i": i }} className="grid h-24 place-items-center rounded-card border border-line bg-surface/70 font-mono text-sm text-white/70">
            --i: {i}
          </li>
        ))}
      </ul>
    ),
    code: (p) => `<ul data-reveal-children style={{ "--reveal-duration": "${p.duration}ms" }}>\n  {items.map((item, i) => <li key={item} style={{ "--i": i }}>…</li>)}\n</ul>`,
  },
}
