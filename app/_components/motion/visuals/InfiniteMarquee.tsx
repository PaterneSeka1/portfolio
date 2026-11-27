import type { CSSProperties, ReactNode } from "react"

/**
 * Infinite horizontal marquee (R1), pure CSS. The content is rendered twice;
 * the copy is aria-hidden, so lists are read once. Pauses on hover (option),
 * on keyboard focus and when off-screen (data-ambient). Static and wrapped
 * when motion is not allowed.
 *
 * Props: speed (seconds per loop, default 40), reverse, pauseOnHover,
 * gap (CSS length), fade (edge fade, %), label (accessible name of the list),
 * decorative (hide the whole marquee from assistive technologies when the same
 * content is available elsewhere on the page).
 */
export default function InfiniteMarquee({
  children,
  speed = 40,
  reverse = false,
  pauseOnHover = true,
  gap = "2rem",
  fade = 12,
  className = "",
  trackClassName = "",
  label,
  decorative = false,
}: {
  children: ReactNode
  speed?: number
  reverse?: boolean
  pauseOnHover?: boolean
  gap?: string
  fade?: number
  className?: string
  trackClassName?: string
  label?: string
  decorative?: boolean
}) {
  const style = {
    "--marquee-duration": `${speed}s`,
    "--marquee-direction": reverse ? "reverse" : "normal",
    "--marquee-gap": gap,
    "--marquee-fade": `${fade}%`,
  } as CSSProperties
  return (
    <div
      className={`pm-marquee ${className}`}
      style={style}
      data-ambient=""
      {...(pauseOnHover ? { "data-pause-on-hover": "" } : {})}
      {...(decorative ? { "aria-hidden": true } : {})}
    >
      <ul className={`pm-marquee-track ${trackClassName}`} aria-label={decorative ? undefined : label}>
        {children}
      </ul>
      <ul className={`pm-marquee-track ${trackClassName}`} aria-hidden="true">
        {children}
      </ul>
    </div>
  )
}
