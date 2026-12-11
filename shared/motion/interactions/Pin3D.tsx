import type { CSSProperties, ElementType, ReactNode } from "react"

/**
 * 3D pin (V2, R1-08 "3D card"): on hover / focus the card tilts back into a
 * plane (rotateX), a floating label rises above it on a light beam, and rings
 * expand at the foot of the beam; everything returns with a spring when the
 * pointer leaves. Pure CSS (Server Component), keyboard-friendly (:focus-within).
 * Touch: the label is always shown, flat card (no hover simulated).
 * Reduced motion: flat card, label always shown, no rings.
 *
 * Props: label (floating pill content), tilt (deg, default 40), as, className.
 */
export default function Pin3D({
  as: Tag = "div",
  label,
  tilt = 40,
  className = "",
  style,
  children,
}: {
  as?: ElementType
  label: ReactNode
  tilt?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  return (
    <Tag className={`pm-pin ${className}`} style={{ "--pin-tilt": `${tilt}deg`, ...style } as CSSProperties}>
      <div className="pm-pin-stage">
        <div className="pm-pin-card">{children}</div>
        <div aria-hidden="true" className="pm-pin-rings">
          <span />
          <span />
          <span />
        </div>
      </div>
      <div className="pm-pin-label">
        <span className="pm-pin-pill">{label}</span>
        <span aria-hidden="true" className="pm-pin-beam" />
      </div>
    </Tag>
  )
}
