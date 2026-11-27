import type { CSSProperties } from "react"

/**
 * Image revealed in slices (V2, CSS only, Server Component): the picture is
 * cut into `slices` bands that slide into place one after another.
 *
 * - trigger "view" (default): plays when scrolled into view (MotionObserver,
 *   `data-reveal="slices"`); trigger "load": plays on first paint.
 * - Each band holds a full-size copy of the image, offset so the bands line up
 *   exactly (object-fit: cover); the copies are decorative, the root carries
 *   role="img" + aria-label.
 * - Reduced motion / no JS: the complete image, immediately.
 *
 * Props: src, alt, slices (2…12, default 5), direction ("up" | "down" |
 * "left" | "right", default "up"), duration (ms, default 900), stagger (ms,
 * default 80), trigger, className (give it a size or an aspect ratio).
 */
export default function ImageSliceReveal({
  src,
  alt,
  slices = 5,
  direction = "up",
  duration = 900,
  stagger = 80,
  trigger = "view",
  className = "",
  style,
}: {
  src: string
  alt: string
  slices?: number
  direction?: "up" | "down" | "left" | "right"
  duration?: number
  stagger?: number
  trigger?: "view" | "load"
  className?: string
  style?: CSSProperties
}) {
  const count = Math.min(12, Math.max(2, Math.round(slices)))
  const vertical = direction === "up" || direction === "down"
  return (
    <div
      role="img"
      aria-label={alt}
      className={`pm-slices ${className}`}
      data-slices-dir={direction}
      data-slices-trigger={trigger}
      {...(trigger === "view" ? { "data-reveal": "slices" } : {})}
      style={
        {
          "--slices": count,
          "--slices-duration": `${duration}ms`,
          "--slices-stagger": `${stagger}ms`,
          gridTemplateColumns: vertical ? `repeat(${count}, 1fr)` : undefined,
          gridTemplateRows: vertical ? undefined : `repeat(${count}, 1fr)`,
          ...style,
        } as CSSProperties
      }
    >
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="pm-slice" style={{ "--k": index } as CSSProperties}>
          <span className="pm-slice-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              aria-hidden="true"
              decoding="async"
              style={
                vertical
                  ? { width: `${count * 100}%`, height: "100%", left: `${-index * 100}%`, top: 0 }
                  : { height: `${count * 100}%`, width: "100%", top: `${-index * 100}%`, left: 0 }
              }
            />
          </span>
        </span>
      ))}
    </div>
  )
}
