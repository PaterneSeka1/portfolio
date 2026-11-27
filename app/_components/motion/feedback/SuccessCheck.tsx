/**
 * Circle + check drawn with strokes (success state). Decorative: pair it with
 * a text message in a live region. Static when motion is not allowed.
 */
export default function SuccessCheck({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 28 28" width={size} height={size} className={`pm-check ${className}`} aria-hidden="true" focusable="false">
      <circle cx="14" cy="14" r="12" />
      <path d="M8.5 14.5l3.5 3.5 7.5-8" />
    </svg>
  )
}
