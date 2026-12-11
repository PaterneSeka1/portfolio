import type { RevealOptions } from "./motion.types.ts"

/**
 * Named reveal presets: the choreography vocabulary shared by every project.
 * Components accept `preset` (a key of this object) or explicit options;
 * explicit options win. Durations in ms.
 */
export const revealPresets = {
  /** Section copy block: soft rise. */
  section: { variant: "fade-up" },
  /** Cards in a grid: rise, staggered by index. */
  card: { variant: "fade-up", intensity: "subtle" },
  /** Large visual / screenshot: clip mask opening from the bottom. */
  image: { variant: "image", duration: 1100, easing: "mask" },
  /** Editorial panel: horizontal clip wipe. */
  panel: { variant: "clip", duration: 950, easing: "mask" },
  /** Secondary element sliding in from the side. */
  aside: { variant: "fade-left", intensity: "subtle" },
  /** Small badge / chip. */
  chip: { variant: "scale", intensity: "subtle", duration: 500 },
  /** Calm zones: opacity only. */
  quiet: { variant: "fade", duration: 600 },
} as const satisfies Record<string, RevealOptions>

export type RevealPresetName = keyof typeof revealPresets

export function resolveReveal(preset?: RevealPresetName, options: RevealOptions = {}): RevealOptions {
  return { ...(preset ? revealPresets[preset] : {}), ...options }
}
