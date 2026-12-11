"use client"

import { styles, useLayerClass, useParticles } from "./useParticles"

const COLORS = ["var(--color-accent-light)", "#f9d5e5", "#fff1b8", "#c7f0db"]

/** Soft drifting petals / ovals in pastel tones (original shapes). */
export default function Petals({ density = 1, contained = false }) {
  const className = useLayerClass(contained)
  const petals = useParticles(12, density, (index, random) => ({
    id: index,
    left: `${random() * 100}%`,
    size: 8 + random() * 8,
    duration: 16 + random() * 10,
    delay: -random() * 26,
    drift: `${(random() - 0.5) * 120}px`,
    color: COLORS[index % COLORS.length],
  }))
  return (
    <div className={className} aria-hidden="true">
      {petals.map((petal) => (
        <span
          key={petal.id}
          className={styles.petal}
          style={{ left: petal.left, width: petal.size, height: petal.size * 0.7, background: petal.color, animationDuration: `${petal.duration}s`, animationDelay: `${petal.delay}s`, "--drift": petal.drift }}
        />
      ))}
    </div>
  )
}
