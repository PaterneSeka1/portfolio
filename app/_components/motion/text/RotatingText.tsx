"use client"

import { useEffect, useRef, useState } from "react"

import { useReducedMotion } from "../hooks/useMotion.ts"
import { usePageVisibility } from "../hooks/usePageVisibility.ts"
import { useInViewport } from "../hooks/useInViewport.ts"

/**
 * Cycles through short phrases with a masked vertical swap. The full list
 * is exposed once to assistive technologies (no live announcements); the
 * cycling copy is aria-hidden. Pauses off-screen, in background tabs, on
 * hover / focus, and stops on the first item when motion is reduced.
 *
 * Props: items (strings), interval (ms, default 2600), className, srLabel (prefix read before the list).
 */
export default function RotatingText({
  items,
  interval = 2600,
  className = "",
  srLabel,
}: {
  items: string[]
  interval?: number
  className?: string
  srLabel?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [index, setIndex] = useState(0)
  const indexRef = useRef(0)
  const [leaving, setLeaving] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const reduced = useReducedMotion()
  const visible = usePageVisibility()
  const inView = useInViewport(ref)
  const running = !reduced && visible && inView && !paused && items.length > 1

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      const current = indexRef.current
      indexRef.current = (current + 1) % items.length
      setLeaving(current)
      setIndex(indexRef.current)
    }, interval)
    return () => window.clearInterval(timer)
  }, [running, interval, items.length])

  const shown = reduced ? 0 : index

  return (
    <span
      ref={ref}
      className={className}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="pm-sr-only">
        {srLabel ? `${srLabel} ` : ""}
        {items.join(", ")}
      </span>
      <span className="pm-rotate" aria-hidden="true">
        {items.map((item, key) => (
          <span
            key={`${key}-${item}`}
            className="pm-rotate-item"
            {...(key === shown ? { "data-current": "" } : {})}
            {...(key === leaving && key !== shown ? { "data-leaving": "" } : {})}
          >
            {item}
          </span>
        ))}
      </span>
    </span>
  )
}
