import type { CSSProperties, ElementType } from "react"
import { splitText } from "../core/motion.utils.ts"

/**
 * Letters rising and falling in a sine wave (V2, kinetic typography).
 * Pure CSS, Server Component: each letter gets its index (--ci) and the delay
 * is derived from it, so the wave travels along the word.
 *
 * - trigger "loop": runs continuously while visible (`data-ambient`, paused
 *   off-screen by MotionObserver and in profiles without ambient loops);
 * - trigger "hover": runs while the element (or the closest link / button /
 *   `.pm-wave-host`) is hovered or focused.
 * Accessibility: the full text is read once (sr-only copy), letters are
 * aria-hidden. Reduced motion: static text.
 *
 * Props: text, amplitude (em, default 0.25), duration (ms per wave, default
 * 1600), stagger (ms between letters, default 60), trigger, as, className.
 * Short display text only (one line).
 */
export default function TextWave({
  as: Tag = "span",
  text,
  amplitude = 0.25,
  duration = 1600,
  stagger = 60,
  trigger = "loop",
  className = "",
  style,
}: {
  as?: ElementType
  text: string
  amplitude?: number
  duration?: number
  stagger?: number
  trigger?: "loop" | "hover"
  className?: string
  style?: CSSProperties
}) {
  let charIndex = 0
  return (
    <Tag
      className={`pm-wave ${className}`}
      data-wave-trigger={trigger}
      data-ambient={trigger === "loop" ? "" : undefined}
      style={{ "--wave-amp": `${amplitude}em`, "--wave-duration": `${duration}ms`, "--wave-stagger": `${stagger}ms`, ...style } as CSSProperties}
    >
      <span className="pm-sr-only">{text}</span>
      <span aria-hidden="true">
        {splitText(text).map((token, key) =>
          token.type === "space" ? (
            " "
          ) : (
            <span key={key} className="pm-wave-word">
              {token.chars.map((char, i) => (
                <span key={i} className="pm-wave-char" style={{ "--ci": charIndex++ } as CSSProperties}>
                  {char}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </Tag>
  )
}
