"use client"

import { styles, useLayerClass, useParticles } from "./useParticles"

/** Light snow: few small flakes, slow, never piling up in front of content. */
export default function Snow({ density = 1, contained = false }) {
  const className = useLayerClass(contained)
  const flakes = useParticles(22, density, (index, random) => ({
    id: index,
    left: `${random() * 100}%`,
    size: 2 + random() * 3,
    duration: 10 + random() * 8,
    delay: -random() * 18,
    drift: `${(random() - 0.5) * 60}px`,
  }))
  return (
    <div className={className} aria-hidden="true">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className={styles.flake}
          style={{ left: flake.left, width: flake.size, height: flake.size, animationDuration: `${flake.duration}s`, animationDelay: `${flake.delay}s`, "--drift": flake.drift }}
        />
      ))}
    </div>
  )
}
