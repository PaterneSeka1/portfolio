import type { CSSProperties, ReactNode } from "react"

/**
 * Line-drawing SVG revealed on scroll: each <polygon>/<path> strokes itself,
 * then fills (signature monogram reveal). Give each shape style={{"--pi": i}}
 * for the stagger and set `pathLength` larger than the real perimeter
 * (or measure it) through --path-length. Static when motion is not allowed.
 */
export default function AnimatedSVG({
  children,
  viewBox,
  className = "",
  title,
  pathLength = 2400,
  stroke = 4,
}: {
  children: ReactNode
  viewBox: string
  className?: string
  title?: string
  pathLength?: number
  stroke?: number
}) {
  return (
    <svg
      viewBox={viewBox}
      className={`pm-monogram ${className}`}
      fill="currentColor"
      data-reveal="fade"
      style={{ "--path-length": pathLength, "--monogram-stroke": stroke } as CSSProperties}
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true, focusable: "false" })}
    >
      {children}
    </svg>
  )
}
