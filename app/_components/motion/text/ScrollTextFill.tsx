import type { CSSProperties, ElementType } from "react"
import ScrollScene from "../scroll/ScrollScene.tsx"
import { splitText } from "../core/motion.utils.ts"

/**
 * Text that fills in while it scrolls through the viewport (V2).
 * Server Component: the words are real text in the DOM, read once by screen
 * readers (the visual layer only changes colour/opacity, never the content).
 *
 * variants:
 * - "words" (default): each word goes from dim to full colour in reading order
 * - "stroke": outlined words become solid
 * - "mask": a highlight sweeps behind the words
 * Progress comes from <ScrollScene> (--progress, shared rAF, both directions).
 * Reduced motion / no JS: the text is fully filled.
 *
 * Use it for short statements (one or two sentences), never for paragraphs
 * people need to read quickly.
 */
export default function ScrollTextFill({
  as: Tag = "p",
  text,
  variant = "words",
  className = "",
  style,
  start = 0.15,
  end = 0.6,
  ...props
}: {
  as?: ElementType
  text: string
  variant?: "words" | "stroke" | "mask"
  className?: string
  style?: CSSProperties
  /** Scene progress where the first word starts filling (0…1). */
  start?: number
  /** Scene progress where the last word is full (0…1). */
  end?: number
  [key: string]: unknown
}) {
  const tokens = splitText(text)
  const words = tokens.filter((token) => token.type === "word").length
  return (
    <ScrollScene
      as={Tag}
      className={`pm-fill pm-fill-${variant} ${className}`}
      style={{ "--fill-words": words, "--fill-start": start, "--fill-end": end, ...style } as CSSProperties}
      {...props}
    >
      {tokens.map((token, index) =>
        token.type === "space" ? (
          " "
        ) : (
          <span key={index} className="pm-fill-word" style={{ "--w": token.index } as CSSProperties}>
            {token.value}
          </span>
        ),
      )}
    </ScrollScene>
  )
}
