"use client"

import { useEffect, useRef, useState } from "react"
import { useReducedMotion } from "../hooks/useMotion.ts"
import { useInViewport } from "../hooks/useInViewport.ts"

/**
 * Counts up to a REAL value when scrolled into view (easeOutQuart, R2).
 * The final value is server-rendered and exposed to assistive technologies;
 * only the counting copy is aria-hidden. Never use it with invented figures.
 * Props: value, duration (ms, default 1100), locale (Intl locale, default fr-FR), className.
 */
export default function AnimatedCounter({
  value,
  duration = 1100,
  locale = "fr-FR",
  className = "",
}: {
  value: number
  duration?: number
  locale?: string
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInViewport(ref, { once: true })
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(0)
  const format = (n: number) => new Intl.NumberFormat(locale).format(Math.round(n))

  useEffect(() => {
    if (!inView || reduced) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      setShown(value * (1 - Math.pow(1 - t, 4)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [inView, reduced, value, duration])

  return (
    <span ref={ref} className={className}>
      <span className="pm-sr-only">{format(value)}</span>
      <span aria-hidden="true" style={{ fontVariantNumeric: "tabular-nums" }}>
        {format(!inView || reduced ? value : shown)}
      </span>
    </span>
  )
}
