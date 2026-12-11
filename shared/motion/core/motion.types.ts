/**
 * Paterne Motion Kit — shared types.
 * Convention: every duration / delay / stagger of the public API is expressed
 * in MILLISECONDS (same unit as CSS custom properties). Distances are pixels
 * unless the name says otherwise (`Percent`, `Vh`).
 */

export type MotionProfileName =
  | "showcase"
  | "cinematic"
  | "immersive"
  | "premium"
  | "playful"
  | "professional"
  | "functional"
  | "minimal"
  | "reduced"

/**
 * Graphics quality tier, chosen from the profile, the user's preferences and
 * the capabilities actually observed on the device (never from the user agent):
 * - high: WebGL, pinned scenes, multi-layer parallax, rich interactions
 * - balanced: main effects kept, fewer particles, lower canvas resolution
 * - lightweight: CSS / SVG only, no WebGL, no smooth scrolling
 * - reduced: content shown immediately, no non-essential motion
 */
export type GraphicsQuality = "high" | "balanced" | "lightweight" | "reduced"

/**
 * Capabilities a profile unlocks. These are real features, not multipliers:
 * a profile without `pin` never pins a section, whatever the device.
 */
export interface MotionCapabilities {
  /** Scroll-pinned scenes (ScrollSequence, HorizontalGallery…). */
  pin: boolean
  /** Scroll-scrubbed timelines (GSAP ScrollTrigger). */
  scrub: boolean
  /** Effects reacting to scroll velocity (marquee, skew, backgrounds). */
  velocity: boolean
  /** Optional WebGL / shader effects. */
  webgl: boolean
  /** Inertial smooth scrolling (Lenis) on fine pointers. */
  smoothScroll: boolean
  /** Expressive 3D (large tilts, perspective scenes). */
  depth: boolean
}

/** User choice: follow the OS setting, force full motion, or force reduced motion. */
export type MotionMode = "auto" | "full" | "reduced"

export type RevealVariant =
  | "fade"
  | "fade-up"
  | "fade-down"
  | "fade-left"
  | "fade-right"
  | "scale"
  | "blur"
  | "mask"
  | "clip"
  | "image"

export type RevealIntensity = "subtle" | "normal" | "strong"

export type CubicBezier = readonly [number, number, number, number]

export interface MotionProfile {
  name: MotionProfileName
  /** Multiplier applied to every duration token. */
  duration: number
  /** Multiplier applied to every distance token. */
  distance: number
  /** Multiplier applied to every stagger token. */
  stagger: number
  /** 0…1 strength of scroll parallax. */
  parallax: number
  /** 0…1 strength of pointer effects (tilt, magnetic, spotlight). */
  pointer: number
  /** Whether ambient / looping animations (marquee, glow) may run. */
  ambient: boolean
  /** Intro sequence allowed on first visit. */
  intro: "full" | "short" | "none"
  /** Default easing name for entrances. */
  ease: EasingName
  /** Extra capabilities (V2). Profiles without them behave exactly as in V1. */
  capabilities: MotionCapabilities
}

export type EasingName = "standard" | "enter" | "expo" | "exit" | "emphasized" | "mask" | "linear"

export interface RevealOptions {
  variant?: RevealVariant
  intensity?: RevealIntensity
  /** ms */
  duration?: number
  /** ms */
  delay?: number
  /** Sibling index used for the stagger. */
  index?: number
  /** ms between siblings */
  stagger?: number
  easing?: EasingName
  /** Replays every time the element re-enters the viewport. */
  repeat?: boolean
}
