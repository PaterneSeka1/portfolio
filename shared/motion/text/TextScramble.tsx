"use client"

import { useEffect, useRef, useState } from "react"
import { useReducedMotion } from "../hooks/useMotion.ts"

const GLYPHS = "<>/{}[]=+*#_-01"

/**
 * Decodes text through random technical glyphs, left to right, whenever
 * `text` changes (status lines, labels). The final text is always rendered
 * for assistive technologies; the scrambling copy is aria-hidden.
 * Props: text, duration (ms, default 700), className.
 */
export default function TextScramble({ text, duration = 700, className = "" }: { text: string; duration?: number; className?: string }) {
  const [display, setDisplay] = useState(text)
  const reduced = useReducedMotion()
  const frame = useRef(0)

  useEffect(() => {
    if (reduced) return
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const settled = Math.floor(progress * text.length)
      let out = text.slice(0, settled)
      for (let i = settled; i < text.length; i++) {
        out += text[i] === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
      }
      setDisplay(out)
      if (progress < 1) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame.current)
  }, [text, duration, reduced])

  return (
    <span className={className}>
      <span className="pm-sr-only">{text}</span>
      <span aria-hidden="true">{reduced ? text : display}</span>
    </span>
  )
}
