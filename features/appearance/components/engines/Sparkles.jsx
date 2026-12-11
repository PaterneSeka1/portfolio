"use client"

import { styles, useLayerClass, useParticles } from "./useParticles"

/** Discreet glowing points along the edges of the screen (slow, no flashing). */
export default function Sparkles({ density = 1, contained = false }) {
  const className = useLayerClass(contained)
  const sparks = useParticles(14, density, (index, random) => {
    const edge = random() < 0.5
    return {
      id: index,
      left: `${edge ? random() * 14 : 86 + random() * 14}%`,
      top: `${10 + random() * 80}%`,
      size: 4 + random() * 5,
      delay: -random() * 5,
    }
  })
  return (
    <div className={className} aria-hidden="true">
      {sparks.map((spark) => (
        <span key={spark.id} className={styles.spark} style={{ left: spark.left, top: spark.top, width: spark.size, height: spark.size, animationDelay: `${spark.delay}s` }} />
      ))}
    </div>
  )
}
