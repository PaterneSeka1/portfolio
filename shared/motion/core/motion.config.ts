import type { MotionCapabilities, MotionProfile, MotionProfileName } from "./motion.types.ts"

const NONE: MotionCapabilities = { pin: false, scrub: false, velocity: false, webgl: false, smoothScroll: false, depth: false }

/**
 * Motion profiles: one set of components, several intensities.
 * - showcase: creative showcase (this site's public pages, V2) — unlocks
 *   pinned scenes, scrubbed timelines, scroll velocity, WebGL, smooth scroll
 * - cinematic: creative portfolio (V1 public pages)
 * - immersive: marketing / showcase site
 * - premium: public showcase / institutional site (V3): elegant reveals and
 *   route transitions, moderate scrubbing, no pinned scenes or WebGL
 * - playful: educational app (springier, quicker)
 * - professional: business app (short, no parallax)
 * - functional: business apps and back-offices (V3): fast feedback and
 *   discreet transitions, nothing continuous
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
  premium: {
    name: "premium",
    duration: 0.8,
    distance: 0.7,
    stagger: 0.8,
    parallax: 0.4,
    pointer: 0.6,
    ambient: true,
    intro: "short",
    ease: "enter",
    capabilities: { ...NONE, scrub: true },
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
  functional: {
    name: "functional",
    duration: 0.45,
    distance: 0.3,
    stagger: 0.5,
    parallax: 0,
    pointer: 0,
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

/**
 * The four families of the V3 brief, mapped onto the kit's profiles (no
 * rename: existing profiles keep their behaviour and their tests).
 * - Cinematic → `showcase`: everything unlocked (pinned scenes, scrub, WebGL,
 *   smooth scroll, depth). This portfolio's public pages.
 * - Immersive → `immersive`: educational / interactive experiences.
 * - Premium → `premium`: showcase sites and public platforms.
 * - Functional → `functional`: dashboards and business apps (this site's admin
 *   already behaves this way through plain CSS: admin.css).
 */
export const motionFamilies = {
  cinematic: "showcase",
  immersive: "immersive",
  premium: "premium",
  functional: "functional",
} as const satisfies Record<string, MotionProfileName>

export type MotionFamily = keyof typeof motionFamilies

export const DEFAULT_PROFILE: MotionProfileName = "cinematic"

/** Profile used by this portfolio's public pages. */
export const SHOWCASE_PROFILE: MotionProfileName = "showcase"

/** localStorage key of the user's motion choice (auto | full | reduced). */
export const MOTION_STORAGE_KEY = "pm-motion"

/** sessionStorage key marking that the intro already played in this tab. */
export const INTRO_STORAGE_KEY = "pm-intro"
