"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Pause, Play, RotateCcw } from "lucide-react"
import ScrollSequence from "../../_components/motion/scenes/ScrollSequence"
import { parseSeq, seq, seqMarkers } from "../../_components/motion/scenes/sequence"
import { loadGsap } from "../../_components/motion/engines/gsap-adapter"
import { useMotionQuality, useReducedMotion } from "../../_components/motion/hooks/useMotion"

/** The inspected scene: one description, used by both modes. */
export function sceneSteps(p) {
  return {
    title: [
      { at: 0, dur: 0.3, from: { yPercent: 110, opacity: 0 }, to: { yPercent: 0, opacity: 1 }, ease: p.ease, label: "Titre — entrée" },
      { at: 0.72, dur: 0.28, to: { xPercent: -18, opacity: 0.25 }, ease: p.ease, label: "Titre — sortie" },
    ],
    bar: [{ at: 0.05, dur: 0.9, from: { scaleX: 0 }, ease: "none", label: "Barre de progression" }],
    cards: [
      { at: 0.2, dur: 0.35, targets: "li", stagger: p.stagger, from: { y: p.distance, opacity: 0, rotate: 6 }, ease: p.ease, label: "Cartes (stagger)" },
    ],
    disc: [{ at: 0.45, dur: 0.3, from: { scale: 0, rotate: -120 }, ease: "back.out(1.7)", label: "Pastille" }],
  }
}

function Scene({ steps }) {
  return (
    <div className="relative grid h-full min-h-80 content-center gap-6 overflow-hidden rounded-card border border-line bg-surface/60 p-6">
      <div className="absolute inset-x-6 top-4 h-1 origin-left rounded-full bg-accent-light" {...seq(steps.bar)} />
      <h3 className="font-heading text-4xl font-bold text-white" {...seq(steps.title)}>
        Timeline Inspector
      </h3>
      <ul className="grid grid-cols-3 gap-3" {...seq(steps.cards)}>
        {["seq()", "parseSeq", "onTimeline"].map((label) => (
          <li key={label} className="rounded-control border border-white/15 bg-ink px-3 py-6 text-center font-mono text-xs text-white/80">
            {label}
          </li>
        ))}
      </ul>
      <span className="absolute right-6 bottom-6 h-14 w-14 rounded-full bg-accent" {...seq(steps.disc)} />
    </div>
  )
}

/** Builds a paused timeline exactly like ScrollSequence does (same parseSeq, same 0…1 span). */
function buildTimeline(gsap, root) {
  const timeline = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut", duration: 0.2 } })
  for (const element of Array.from(root.querySelectorAll("[data-seq]"))) {
    for (const step of parseSeq(element.getAttribute("data-seq"))) {
      const targets = step.targets ? element.querySelectorAll(step.targets) : element
      const vars = { ...(step.to ?? {}), duration: step.dur ?? 0.2, ...(step.ease ? { ease: step.ease } : {}), ...(step.stagger !== undefined ? { stagger: step.stagger } : {}) }
      if (step.from && step.to) timeline.fromTo(targets, step.from, vars, step.at)
      else if (step.from) timeline.from(targets, { ...step.from, ...vars }, step.at)
      else timeline.to(targets, vars, step.at)
    }
  }
  timeline.set({}, {}, 1)
  return timeline
}

/**
 * Timeline Inspector (Motion Lab V2, §58).
 * - "manual": a paused GSAP timeline built from the same seq() markup
 *   (loadGsap + parseSeq), driven by the slider and play / pause / replay.
 * - "scroll": the real <ScrollSequence>, its timeline received through
 *   onTimeline; the slider scrolls the page to the matching position.
 */
export default function TimelineInspector({ p }) {
  const steps = useMemo(() => sceneSteps(p), [p])
  const specKey = JSON.stringify(steps)
  const reduced = useReducedMotion()
  const { settings } = useMotionQuality()
  const stageRef = useRef(null)
  const [timeline, setTimeline] = useState(null)
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(null)
  const scrollMode = p.mode === "scroll"

  // Rows of the track: every step of every element, with its label (seqMarkers).
  const rows = useMemo(
    () =>
      Object.entries(steps).flatMap(([element, list]) =>
        seqMarkers(parseSeq(JSON.stringify(list))).map((marker, index) => ({ ...marker, key: `${element}-${index}`, element })),
      ),
    [steps],
  )

  // Manual mode: build a paused timeline from the seq() attributes.
  useEffect(() => {
    if (scrollMode || reduced) return
    const root = stageRef.current
    if (!root) return
    let cancelled = false
    let context = null
    loadGsap()
      .then(({ gsap }) => {
        if (cancelled) return
        let built = null
        context = gsap.context(() => {
          built = buildTimeline(gsap, root)
        }, root)
        built.eventCallback("onUpdate", () => setProgress(built.progress()))
        built.eventCallback("onComplete", () => setPlaying(false))
        setTimeline(built)
        setProgress(0)
        setPlaying(false)
      })
      .catch((reason) => !cancelled && setError(String(reason)))
    return () => {
      cancelled = true
      context?.revert()
      setTimeline(null)
    }
  }, [specKey, scrollMode, reduced])

  // Duration of the full timeline in manual mode (timeline spans 0…1 → timeScale).
  useEffect(() => {
    if (timeline && !scrollMode) timeline.timeScale(1 / p.duration)
  }, [timeline, p.duration, scrollMode])

  // Scroll mode: follow the real timeline while it is scrubbed by the scroll.
  useEffect(() => {
    if (!scrollMode || !timeline) return
    let frame = 0
    const tick = () => {
      setProgress(timeline.progress())
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [scrollMode, timeline])

  const seek = (value) => {
    if (!timeline) return
    if (scrollMode) {
      const trigger = timeline.scrollTrigger
      if (trigger) window.scrollTo({ top: trigger.start + value * (trigger.end - trigger.start), behavior: "instant" })
      return
    }
    timeline.pause()
    setPlaying(false)
    timeline.progress(value)
    setProgress(value)
  }
  const play = () => {
    if (!timeline || scrollMode) return
    if (timeline.progress() >= 1) timeline.progress(0)
    timeline.play()
    setPlaying(true)
  }
  const pause = () => {
    timeline?.pause()
    setPlaying(false)
  }
  const replay = () => {
    if (!timeline || scrollMode) return
    timeline.restart()
    setPlaying(true)
  }

  const total = scrollMode ? `${p.length} vh de scroll` : `${p.duration} s`
  const span = (marker) => (scrollMode ? `${Math.round((marker.end - marker.at) * p.length)} vh` : `${((marker.end - marker.at) * p.duration).toFixed(2)} s`)
  const trigger = scrollMode && timeline?.scrollTrigger

  return (
    <div className="grid gap-5">
      {scrollMode ? (
        <>
          <p className="text-sm text-white/60">
            Mode scroll : la vraie <code>&lt;ScrollSequence length={p.length}&gt;</code> ci-dessous, épinglée{" "}
            {settings.pin && !reduced ? "(épinglage actif)" : "— épinglage indisponible ici (viewport < 1024 px, palier léger ou reduced) : section statique"}. Faites défiler la page ou utilisez le curseur.
          </p>
          <ScrollSequence length={p.length} scrub={p.scrub} onTimeline={setTimeline} className="rounded-card" stickyClassName="grid place-items-center p-4">
            <div className="w-full max-w-3xl">
              <Scene steps={steps} />
            </div>
          </ScrollSequence>
        </>
      ) : (
        <div ref={stageRef}>
          <Scene steps={steps} />
        </div>
      )}

      <section aria-label="Timeline Inspector" className="rounded-card border border-line bg-[#060d15] p-4 text-xs text-white/75">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="infra-control" onClick={playing ? pause : play} disabled={scrollMode || !timeline} aria-label={playing ? "Pause" : "Lecture"}>
            {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          </button>
          <button type="button" className="infra-control" onClick={replay} disabled={scrollMode || !timeline} aria-label="Relire depuis le début">
            <RotateCcw size={15} aria-hidden="true" />
          </button>
          <label className="flex min-w-60 flex-1 items-center gap-3">
            <span className="shrink-0">Progression</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.001}
              value={progress}
              disabled={!timeline}
              onChange={(event) => seek(Number(event.target.value))}
              className="w-full"
              data-testid="inspector-progress"
            />
            <output className="w-14 text-right font-mono text-white" data-testid="inspector-value">
              {(progress * 100).toFixed(1)} %
            </output>
          </label>
        </div>
        <p className="mt-3 text-white/50">
          Durée totale : {total} · étapes : {rows.length} · moteur : GSAP {timeline ? "chargé" : reduced ? "non chargé (reduced : scène statique)" : "en chargement…"}
          {trigger ? ` · déclencheur : top top → bottom bottom (${Math.round(trigger.start)} → ${Math.round(trigger.end)} px)` : ""}
          {error ? ` · erreur : ${error}` : ""}
        </p>
        <ol className="relative mt-4 grid gap-1.5" aria-label="Étapes de la timeline">
          {rows.map((row) => (
            <li key={row.key} className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-3">
              <button type="button" onClick={() => seek(row.at)} className="truncate text-left text-white/80 hover:text-white" title={`Aller à ${Math.round(row.at * 100)} %`}>
                {row.label || row.element}
              </button>
              <span className="relative h-5 rounded bg-white/5">
                <span
                  className={`absolute inset-y-0 rounded ${progress >= row.at && progress <= row.end ? "bg-accent-light" : "bg-accent/50"}`}
                  style={{ left: `${row.at * 100}%`, width: `${Math.max(0.5, (row.end - row.at) * 100)}%` }}
                />
              </span>
              <span className="text-right font-mono text-white/60">{span(row)}</span>
            </li>
          ))}
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-[calc(9rem+0.75rem)] right-[calc(4.5rem+0.75rem)]">
            <span className="absolute inset-y-0 w-px bg-white" style={{ left: `${progress * 100}%` }} />
          </span>
        </ol>
      </section>
    </div>
  )
}

/** Code shown for the inspector demo (reflects the selected parameters). */
export function inspectorCode(p) {
  const s = sceneSteps(p)
  const fmt = (value) => JSON.stringify(value).replace(/"(\w+)":/g, "$1: ").replace(/,/g, ", ")
  return `<ScrollSequence length={${p.length}} scrub={${p.scrub}} onTimeline={(tl) => tl?.progress(0.5)}>
  <span {...seq(${fmt(s.bar)})} />
  <h3 {...seq(${fmt(s.title)})}>…</h3>
  <ul {...seq(${fmt(s.cards)})}>…</ul>
  <span {...seq(${fmt(s.disc)})} />
</ScrollSequence>`
}
