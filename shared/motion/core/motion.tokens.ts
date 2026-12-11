import type { CubicBezier, EasingName } from "./motion.types.ts"

/**
 * Motion tokens (Paterne Motion Kit).
 * Values were calibrated against the two reference sites measured in the
 * browser (docs/motion/REFERENCE_ANIMATIONS.md): R2 uses ~1000–1200 ms
 * entrances on cubic-bezier(.22,.8,.2,1) and 800–1000 ms masks on
 * cubic-bezier(.77,0,.18,1). They are the "cinematic" baseline; profiles scale
 * them (motion.config.ts). Mirrored as CSS custom properties in
 * styles/motion.css — keep both in sync (a unit test checks it).
 */

/** Durations in milliseconds, by intent. */
export const durations = {
  /** Immediate feedback: press, toggle (80–150). */
  feedback: 120,
  /** Micro-interactions: hover, focus, colour (150–250). */
  micro: 200,
  /** Component transitions: menu items, accordions (250–450). */
  component: 380,
  /** Section reveal on scroll (450–800). */
  section: 720,
  /** Editorial text reveal, image masks (600–1000). */
  editorial: 950,
  /** Cinematic: intro, hero, page curtain (800–1400). */
  cinematic: 1200,
} as const

/** Stagger between siblings, in milliseconds. */
export const staggers = {
  chars: 32,
  words: 60,
  items: 90,
  sections: 140,
} as const

/** Translation distances in pixels. */
export const distances = {
  xs: 2,
  sm: 8,
  md: 24,
  lg: 40,
  xl: 80,
} as const

/** Parallax depth in pixels for a full pointer / scroll range. */
export const depths = {
  far: 6,
  mid: 14,
  near: 26,
} as const

export const easings: Record<EasingName, CubicBezier> = {
  standard: [0.2, 0, 0, 1],
  /** Soft decelerating entrance (R2 entrances and hovers). */
  enter: [0.22, 0.8, 0.2, 1],
  /** Strong expo-out, for short UI entrances. */
  expo: [0.16, 1, 0.3, 1],
  exit: [0.4, 0, 1, 1],
  /** Slight overshoot, for playful / magnetic returns. */
  emphasized: [0.3, 0, 0, 1.15],
  /** In-out for curtains, masks and menus (R2). */
  mask: [0.77, 0, 0.18, 1],
  linear: [0, 0, 1, 1],
}

/**
 * Damped-follow factors per animation frame (0…1, higher = snappier).
 * Used instead of physical springs: a lerp per frame is cheaper and enough
 * for pointer-driven effects.
 */
export const springs = {
  /** Cursor ring (R2 ≈ 0.18: ~90 % of the distance in 300 ms). */
  cursor: 0.18,
  tilt: 0.12,
  magnetic: 0.2,
  parallax: 0.1,
} as const

/** Magnetic interaction defaults (R2: radius 160 px, strength 0.3). */
export const magnetic = {
  radius: 160,
  strength: 0.3,
} as const

export const toCssEasing = (name: EasingName) => `cubic-bezier(${easings[name].join(", ")})`
