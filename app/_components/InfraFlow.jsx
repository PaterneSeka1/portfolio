"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react"
import { Icon } from "@/shared/ui/primitives"
import { useReducedMotion } from "@/shared/motion/hooks/useMotion"
import { useInViewport } from "@/shared/motion/hooks/useInViewport"
import { usePageVisibility } from "@/shared/motion/hooks/usePageVisibility"

const STEP_MS = 1150

/**
 * Teaching simulation of a production path (no network call, no real host):
 * - "request": a request goes from the user down to the database, then the
 *   response travels back (packet along the connectors, nodes light up);
 * - "deploy": from a git push to the new version served over HTTPS.
 * Controls: scenario, play / pause / replay, step by step. Plays once by
 * itself when scrolled into view (motion allowed); with reduced motion it
 * never auto-plays and steps change without travelling packets.
 * The node list is a real ordered list and the current step is written in
 * a status line, so the content does not depend on the animation.
 */
export default function InfraFlow({ title, serverLabel, layers, simulation }) {
  const [scenario, setScenario] = useState("request")
  const [step, setStep] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [autoPlayed, setAutoPlayed] = useState(false)
  const [announce, setAnnounce] = useState(false)
  const rootRef = useRef(null)
  const reduced = useReducedMotion()
  const inView = useInViewport(rootRef, { rootMargin: "-20% 0px" })
  const visible = usePageVisibility()

  const config = simulation[scenario]
  const nodes = scenario === "request" ? layers : config.nodes
  const total = config.steps.length
  const isResponse = scenario === "request" && step === total - 1
  const done = step >= total - 1

  // Auto-play once, the first time the diagram is well in view.
  if (inView && !autoPlayed && !reduced) {
    setAutoPlayed(true)
    setStep(0)
    setPlaying(true)
  }

  const running = playing && inView && visible && !done

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => setStep((value) => value + 1), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [running, step])

  const choose = (next) => {
    setScenario(next)
    setStep(-1)
    setPlaying(false)
  }
  const play = () => {
    setAnnounce(true)
    if (done || step < 0) setStep(0)
    setPlaying(true)
  }
  const next = () => {
    setAnnounce(true)
    setPlaying(false)
    setStep((value) => (value >= total - 1 ? 0 : value + 1))
  }

  // Node index reached by the current step (request: the response returns to node 0).
  const activeNode = step < 0 ? -1 : isResponse ? 0 : Math.min(step, nodes.length - 1)
  const status = step < 0 ? simulation.idle : config.steps[step]
  const counter = step < 0 ? "" : simulation.stepOf.replace("{current}", step + 1).replace("{total}", total)

  const nodeState = (index) => {
    if (isResponse) return "returned"
    if (index === activeNode) return "active"
    if (index < activeNode) return "visited"
    return "idle"
  }

  const renderNode = (layer, index) => (
    <div data-node={nodeState(index)} className="infra-node flex items-center gap-3.5 rounded-card border border-line bg-surface/80 px-4 py-3 shadow-card">
      <span className="infra-node-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-accent/15 text-accent-light">
        <Icon name={layer.icon} size={18} />
      </span>
      <span className="min-w-0">
        <span className="block font-heading text-[15px] font-semibold text-white">{layer.label}</span>
        <span className="block text-[13px] leading-snug text-white/55">{layer.detail}</span>
      </span>
    </div>
  )

  // Connector between node index-1 and index: carries the packet of the current hop.
  const connector = (index) => {
    const forward = !isResponse && step >= 0 && activeNode === index
    const back = isResponse
    return (
      <span aria-hidden="true" className="relative mx-auto block h-7 w-px overflow-hidden bg-white/15">
        {(forward || back) && !reduced && (
          <span
            key={`${scenario}-${step}`}
            className={`infra-packet absolute inset-x-[-3px] h-3 rounded-full ${back ? "infra-packet-back" : ""}`}
            style={{ "--i": back ? nodes.length - index : 0 }}
          />
        )}
        {(forward || (step >= 0 && index < activeNode) || back) && <span className="absolute inset-0 bg-accent-light/60" />}
      </span>
    )
  }

  const [client, ...server] = nodes

  return (
    <figure ref={rootRef} className="mx-auto w-full max-w-md">
      <figcaption className="mb-4 text-xs font-semibold tracking-[0.14em] text-white/50 uppercase">
        {scenario === "request" ? title : config.label}
      </figcaption>

      <div role="group" aria-label={simulation.scenariosLabel} className="mb-5 inline-flex rounded-full border border-line p-1">
        {["request", "deploy"].map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={scenario === key}
            onClick={() => choose(key)}
            className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition-surface sm:text-[13px] ${
              scenario === key ? "bg-white/10 text-white" : "text-white/60 hover:text-white"
            }`}
          >
            {simulation[key].label}
          </button>
        ))}
      </div>

      {/* V2: switching scenario rebuilds the diagram in perspective (keyed remount). */}
      <ol key={scenario} className="infra-diagram">
        <li>{renderNode(client, 0)}</li>
        <li>
          {connector(1)}
          <div className="relative rounded-panel border border-dashed border-white/15 bg-white/1.5 p-3 pt-8 sm:p-4 sm:pt-9">
            <p className="absolute top-3 left-4 text-[11px] font-semibold tracking-[0.14em] text-white/65 uppercase">
              {scenario === "request" ? serverLabel : "CI / CD"}
            </p>
            <ol>
              {server.map((layer, index) => (
                <li key={layer.label}>
                  {index > 0 && connector(index + 1)}
                  {renderNode(layer, index + 1)}
                </li>
              ))}
            </ol>
          </div>
        </li>
      </ol>

      <div className="mt-5 rounded-card border border-line bg-ink/60 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-accent-light uppercase" aria-hidden={!counter}>
            {counter || "—"}
          </p>
          <div className="flex gap-1.5">
            {running ? (
              <button type="button" onClick={() => setPlaying(false)} className="infra-control" aria-label={simulation.pause}>
                <Pause size={15} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" onClick={play} className="infra-control" aria-label={done ? simulation.replay : simulation.play}>
                {done ? <RotateCcw size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              </button>
            )}
            <button type="button" onClick={next} className="infra-control" aria-label={simulation.next}>
              <SkipForward size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
        {/* Announced only after a user action: auto-play stays silent. */}
        <p className="mt-2 min-h-11 text-sm leading-snug text-white/80" {...(announce ? { "aria-live": "polite" } : {})}>
          {status}
        </p>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-white/65">{simulation.note}</p>
    </figure>
  )
}
