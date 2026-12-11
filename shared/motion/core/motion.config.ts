import type { MotionCapabilities, MotionProfile, MotionProfileName } from "./motion.types.ts"

const NONE: MotionCapabilities = { pin: false, scrub: false, velocity: false, webgl: false, smoothScroll: false, depth: false }

/**
 * Motion profiles: one set of components, several intensities.
 * - showcase: creative showcase (this site's public pages, V2) — unlocks
 *   pinned scenes, scrubbed timelines, scroll velocity, WebGL, smooth scroll
 * - cinematic: creative portfolio (V1 public pages)
 * - immersive: marketing / showcase site
 * - playful: educational app (springier, quicker)
 * - professional: business app (short, no parallax)
 * - minimal: dashboards (feedback only)
 * - reduced: accessibility, everything static
 */
export const motionProfiles: Record<MotionProfileName, MotionProfile> = {
  showcase: {
    name: "showcase",
    duration: 1.1,
    distance: 1.4,
    stagger: 1,
    parallax: 1,
    pointer: 1,
    ambient: true,
    intro: "full",
    ease: "enter",
    capabilities: { pin: true, scrub: true, velocity: true, webgl: true, smoothScroll: true, depth: true },
  },
  cinematic: {
    name: "cinematic",
    duration: 1,
    distance: 1,
    stagger: 1,
    parallax: 1,
    pointer: 1,
    ambient: true,
    intro: "full",
    ease: "enter",
    capabilities: { ...NONE, scrub: true, velocity: true },
  },
  immersive: {
    name: "immersive",
    duration: 0.85,
    distance: 0.8,
    stagger: 0.85,
    parallax: 0.7,
    pointer: 0.8,
    ambient: true,
    intro: "short",
    ease: "enter",
    capabilities: { ...NONE, scrub: true, velocity: true, depth: true },
  },
  playful: {
    name: "playful",
    duration: 0.75,
    distance: 0.9,
    stagger: 0.8,
    parallax: 0.5,
    pointer: 1,
    ambient: true,
    intro: "short",
    ease: "emphasized",
    capabilities: { ...NONE, velocity: true },
  },
  professional: {
    name: "professional",
    duration: 0.55,
    distance: 0.4,
    stagger: 0.6,
    parallax: 0,
    pointer: 0.3,
    ambient: false,
    intro: "none",
    ease: "expo",
    capabilities: NONE,
  },
  minimal: {
    name: "minimal",
    duration: 0.4,
    distance: 0.2,
    stagger: 0.4,
    parallax: 0,
    pointer: 0,
    ambient: false,
    intro: "none",
    ease: "standard",
    capabilities: NONE,
  },
  reduced: {
    name: "reduced",
    duration: 0,
    distance: 0,
    stagger: 0,
    parallax: 0,
    pointer: 0,
    ambient: false,
    intro: "none",
    ease: "standard",
    capabilities: NONE,
  },
}

export const DEFAULT_PROFILE: MotionProfileName = "cinematic"

/** Profile used by this portfolio's public pages. */
export const SHOWCASE_PROFILE: MotionProfileName = "showcase"

/** localStorage key of the user's motion choice (auto | full | reduced). */
export const MOTION_STORAGE_KEY = "pm-motion"

/** sessionStorage key marking that the intro already played in this tab. */
export const INTRO_STORAGE_KEY = "pm-intro"
