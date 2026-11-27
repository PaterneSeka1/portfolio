import SplitText, { type SplitTextProps } from "./SplitText.tsx"

/**
 * Words rising from a baseline mask, revealed on scroll: the signature
 * editorial reveal of section titles. Thin preset over <SplitText>.
 * Durations in ms (default: 950 ms per word, 60 ms stagger).
 */
export default function MaskedText(props: SplitTextProps) {
  return <SplitText mask effect="rise" trigger="view" {...props} />
}
