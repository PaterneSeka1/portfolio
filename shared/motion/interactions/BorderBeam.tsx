import type { CSSProperties, ElementType, ReactNode } from "react"

/**
 * Border light (V2, R1-04 / R1-09), reintroduced:
 * - variant "beam": a short beam of light travelling around the border
 * - variant "conic": a rotating conic gradient border
 * - variant "sweep": a light sweep across the surface on hover / focus only
 * Continuous variants run only while visible (`data-ambient`, paused off
 * screen by MotionObserver) and never with reduced motion (static border).
 * Pure CSS (Server Component) using @property --pm-angle.
 *
 * Props: variant, duration (ms, default 6000), color (CSS colour), radius
 * (CSS length, defaults to inherit), active ("always" | "hover").
 */
export default function BorderBeam({
  as: Tag = "div",
  variant = "beam",
  duration = 6000,
  color = "var(--color-accent-light, #7cb2ff)",
  active = "always",
  className = "",
  style,
  children,
  ...props
}: {
  as?: ElementType
  variant?: "beam" | "conic" | "sweep"
  duration?: number
  color?: string
  active?: "always" | "hover"
  className?: string
  style?: CSSProperties
  children?: ReactNode
  [key: string]: unknown
}) {
  return (
    <Tag
      className={`pm-beam pm-beam-${variant} ${className}`}
      data-beam-active={active}
      data-ambient={variant === "sweep" ? undefined : ""}
      style={{ "--beam-duration": `${duration}ms`, "--beam-color": color, ...style } as CSSProperties}
      {...props}
    >
      {children}
      <span aria-hidden="true" className="pm-beam-ring" />
    </Tag>
  )
}
