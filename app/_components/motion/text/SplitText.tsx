import type { CSSProperties, ElementType } from "react"
import { splitText } from "../core/motion.utils.ts"
import type { EasingName } from "../core/motion.types.ts"

export interface SplitTextProps {
  /** Text to split (or pass a string as children). */
  text?: string
  children?: string
  /** Explicit lines (e.g. first name / last name). Overrides `text`. */
  lines?: string[]
  as?: ElementType
  /** "words" (default) or "chars" (letters, for short display text). */
  by?: "words" | "chars"
  /** Clip each word (or line) so it rises from a baseline mask. Default true. */
  mask?: boolean
  /** "rise" (default), "blur" or "fade"; "scrub" lights words with --progress. */
  effect?: "rise" | "blur" | "fade" | "scrub"
  /** "load": plays on first paint (hero). "view": when scrolled into view. */
  trigger?: "load" | "view"
  /** ms */
  delay?: number
  /** ms between words / chars */
  stagger?: number
  /** ms per word / char */
  duration?: number
  easing?: EasingName
  /** Start offset of the rise, CSS length (default 110% = fully masked). */
  from?: string
  className?: string
  lineClassName?: string
  wordClassName?: string
  style?: CSSProperties
  id?: string
}

/**
 * Typographic reveal by word or letter, rendered on the server.
 * Accessibility: the full text is in a visually hidden span; the animated
 * copy is aria-hidden, so screen readers read the sentence once, never
 * letter by letter. Splitting only on breaking spaces keeps French
 * non-breaking spaces (« », :, ?) attached. No JavaScript is needed for
 * trigger="load"; trigger="view" relies on MotionObserver.
 */
export default function SplitText({
  text,
  children,
  lines,
  as: Tag = "span",
  by = "words",
  mask = true,
  effect = "rise",
  trigger = "view",
  delay,
  stagger,
  duration,
  easing,
  from,
  className = "",
  lineClassName = "",
  wordClassName = "",
  style,
  id,
}: SplitTextProps) {
  const source = lines ?? [text ?? children ?? ""]
  const fullText = source.join(" ")
  let wordIndex = 0
  let charIndex = 0

  const vars: Record<string, string> = {}
  if (delay !== undefined) vars["--split-delay"] = `${delay}ms`
  if (stagger !== undefined) vars["--split-stagger"] = `${stagger}ms`
  if (duration !== undefined) vars["--split-duration"] = `${duration}ms`
  if (easing) vars["--split-ease"] = `var(--pm-ease-${easing})`
  if (from) vars["--split-from"] = from
  if (effect === "scrub") vars["--words"] = String(splitText(fullText).filter((t) => t.type === "word").length)

  const renderWords = (value: string) =>
    splitText(value).map((token, key) => {
      if (token.type === "space") return " "
      const wi = wordIndex++
      return (
        <span key={key} className={`pm-word ${wordClassName}`} style={{ "--wi": wi } as CSSProperties}>
          <span className="pm-word-inner">
            {by === "chars"
              ? token.chars.map((char, ck) => (
                  <span key={ck} className="pm-char" style={{ "--ci": charIndex++ } as CSSProperties}>
                    {char}
                  </span>
                ))
              : token.value}
          </span>
        </span>
      )
    })

  return (
    <Tag
      id={id}
      className={className}
      data-split=""
      data-split-by={by}
      data-split-trigger={trigger}
      data-split-effect={effect}
      {...(mask ? { "data-split-mask": "" } : {})}
      style={{ ...vars, ...style }}
    >
      <span className="pm-sr-only">{fullText}</span>
      <span aria-hidden="true">
        {lines
          ? lines.map((line, key) => (
              <span key={key} className={`pm-line ${lineClassName}`}>
                {renderWords(line)}
              </span>
            ))
          : renderWords(fullText)}
      </span>
    </Tag>
  )
}
