"use client"

import { useEffect, useState } from "react"
import { styles, useLayerClass, useParticles } from "./useParticles"

const COLORS = ["var(--color-accent)", "var(--color-accent-light)", "#ffffff", "#fcd34d", "#93c5fd"]
const SEEN_KEY = "ps-confetti-seen"

/** One short burst (≈ 3 s), once per browsing session; then unmounted. */
export default function Confetti({ density = 1, contained = false, session = !contained }) {
  const className = useLayerClass(contained)
  const [done, setDone] = useState(() => {
    if (!session) return false
    try {
      return sessionStorage.getItem(SEEN_KEY) === "1"
    } catch {
      return false
    }
  })
  const pieces = useParticles(40, density, (index, random) => ({
    id: index,
    left: `${10 + random() * 80}%`,
    delay: random() * 0.5,
    drift: `${(random() - 0.5) * 240}px`,
    fall: `${55 + random() * 35}vh`,
    spin: `${360 + random() * 540}deg`,
    color: COLORS[index % COLORS.length],
  }))

  useEffect(() => {
    if (done) return
    try {
      if (session) sessionStorage.setItem(SEEN_KEY, "1")
    } catch {}
    const timer = setTimeout(() => setDone(true), 3400)
    return () => clearTimeout(timer)
  }, [done, session])

  if (done) return null
  return (
    <div className={className} aria-hidden="true">
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className={styles.confetti}
          style={{ left: piece.left, background: piece.color, animationDelay: `${piece.delay}s`, "--drift": piece.drift, "--fall": contained ? "420px" : piece.fall, "--spin": piece.spin }}
        />
      ))}
    </div>
  )
}
