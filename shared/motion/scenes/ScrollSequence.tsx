"use client"

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react"
import { useGsapScene, type GsapEngine } from "../engines/gsap-adapter.ts"
import { useMotionQuality, useReducedMotion } from "../hooks/useMotion.ts"
import { parseSeq } from "./sequence.ts"

type Timeline = ReturnType<GsapEngine["gsap"]["timeline"]>

/**
 * Pinned, scroll-scrubbed scene (V2). The pin is CSS (`position: sticky`
 * inside a taller wrapper), laid out from first paint when <html data-pin>
 * is set by the boot script: no layout shift, no scroll hijacking — the page
 * scrolls natively and the timeline follows (both directions).
 *
 * - length: extra scroll distance in vh while pinned (the scene lasts
 *   100svh + length). Keep it short: 80–180.
 * - Children describe their motion with `seq()` (see sequence.ts).
 * - Without pin (phones, lightweight tier, reduced motion, no JS, GSAP
 *   failure) the children render as a normal, static section.
 * - focusReset: when keyboard focus lands on an element faded out by the
 *   scene, the page scrolls back to the start of the scene: links and CTAs
 *   are never reachable-but-invisible.
 * - Exposes --seq-progress (0…1) on the root for CSS and canvases.
 * - onTimeline: receives the GSAP timeline (inspection tools, tests).
 */
export default function ScrollSequence({
  as: Tag = "div",
  length = 120,
  scrub = 0.6,
  focusReset = true,
  className = "",
  stickyClassName = "",
  style,
  onTimeline,
  children,
  ...props
}: {
  as?: ElementType
  length?: number
  scrub?: number | boolean
  focusReset?: boolean
  className?: string
  stickyClassName?: string
  style?: CSSProperties
  onTimeline?: (timeline: Timeline | null) => void
  children?: ReactNode
  [key: string]: unknown
}) {
  const ref = useRef<HTMLElement>(null)
  const { settings } = useMotionQuality()
  const reduced = useReducedMotion()
  const pinned = settings.pin && !reduced
  // Wait for the load animations (CSS keyframes) inside the scene to end:
  // GSAP reads the current transforms when it builds the timeline, and must
  // not freeze an entrance mid-way. Infinite loops are ignored; 4 s cap.
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    const root = ref.current
    if (!root || !pinned) return
    let cancelled = false
    const finite = (root.getAnimations?.({ subtree: true }) ?? []).filter((animation) => {
      const timing = animation.effect?.getComputedTiming()
      return timing && Number.isFinite(timing.endTime as number)
    })
    Promise.race([
      Promise.allSettled(finite.map((animation) => animation.finished)),
      new Promise((resolve) => window.setTimeout(resolve, 4000)),
    ]).then(() => !cancelled && setSettled(true))
    return () => {
      cancelled = true
    }
  }, [pinned])
  const enabled = pinned && settled

  useGsapScene(
    ref,
    ({ gsap, ScrollTrigger, root }) => {
      const timeline = gsap.timeline({
        defaults: { ease: "power2.inOut", duration: 0.2 },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          scrub,
          invalidateOnRefresh: true,
          onUpdate: (self) => root.style.setProperty("--seq-progress", self.progress.toFixed(4)),
          onToggle: (self) => root.toggleAttribute("data-seq-active", self.isActive),
        },
      })
      for (const element of Array.from(root.querySelectorAll<HTMLElement>("[data-seq]"))) {
        for (const step of parseSeq(element.getAttribute("data-seq"))) {
          const targets = step.targets ? element.querySelectorAll(step.targets) : element
          const vars = { ...(step.to ?? {}), duration: step.dur ?? 0.2, ...(step.ease ? { ease: step.ease } : {}), ...(step.stagger !== undefined ? { stagger: step.stagger } : {}) }
          if (step.from && step.to) timeline.fromTo(targets, step.from, vars, step.at)
          else if (step.from) timeline.from(targets, { ...step.from, ...vars }, step.at)
          else timeline.to(targets, vars, step.at)
        }
      }
      // Normalise: the timeline always spans exactly 0…1 of the scene.
      timeline.set({}, {}, 1)
      root.setAttribute("data-seq-ready", "")
      onTimeline?.(timeline)
      ScrollTrigger.refresh()
      return () => {
        root.removeAttribute("data-seq-ready")
        root.style.removeProperty("--seq-progress")
        onTimeline?.(null)
      }
    },
    {
      enabled,
      deps: [length, scrub],
      // GSAP unavailable: fall back to the static layout everywhere.
      onError: () => document.documentElement.removeAttribute("data-pin"),
    },
  )

  useEffect(() => {
    const root = ref.current
    if (!root || !enabled || !focusReset) return
    const onFocus = (event: FocusEvent) => {
      let node = event.target instanceof HTMLElement ? event.target : null
      while (node && node !== root) {
        if (Number(getComputedStyle(node).opacity) < 0.6) {
          window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY, behavior: "auto" })
          return
        }
        node = node.parentElement
      }
    }
    root.addEventListener("focusin", onFocus)
    return () => root.removeEventListener("focusin", onFocus)
  }, [enabled, focusReset])

  return (
    <Tag
      ref={ref}
      data-sequence=""
      className={`pm-seq ${className}`}
      style={{ "--seq-length": `${length}vh`, ...style } as CSSProperties}
      {...props}
    >
      <div className={`pm-seq-sticky ${stickyClassName}`}>{children}</div>
    </Tag>
  )
}
