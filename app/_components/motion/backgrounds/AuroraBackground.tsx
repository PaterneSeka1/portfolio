import type { CSSProperties } from "react"

/**
 * Aurora background (V2, CSS only, Server Component): three large blurred
 * colour blobs drifting slowly behind the content. No canvas, no JS: the
 * lightweight alternative to ShaderBackground "aurora".
 *
 * - Decorative (aria-hidden, pointer-events none); fills its positioned parent.
 * - Loops only while visible (`data-ambient`, paused off-screen by
 *   MotionObserver) and never in profiles without ambient loops.
 * - Reduced motion: the same gradient, static.
 *
 * Props: colors ([a, b, c] CSS colours), speed (s per cycle, default 18),
 * blur (px, default 60), opacity (0…1, default 0.6), className, style.
 */
export default function AuroraBackground({
  colors = ["#133a7c", "#7cb2ff", "#2dd4bf"],
  speed = 18,
  blur = 60,
  opacity = 0.6,
  className = "",
  style,
}: {
  colors?: [string, string, string]
  speed?: number
  blur?: number
  opacity?: number
  className?: string
  style?: CSSProperties
}) {
  return (
    <div
      aria-hidden="true"
      data-ambient=""
      className={`pm-aurora ${className}`}
      style={
        {
          "--aurora-a": colors[0],
          "--aurora-b": colors[1],
          "--aurora-c": colors[2],
          "--aurora-speed": `${speed}s`,
          "--aurora-blur": `${blur}px`,
          "--aurora-opacity": opacity,
          ...style,
        } as CSSProperties
      }
    >
      <span />
      <span />
      <span />
    </div>
  )
}
