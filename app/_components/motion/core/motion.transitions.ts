/**
 * Paterne Motion Kit — route transitions (V3). Pure data and functions: no
 * React, no DOM access, no router. The Next.js adapter
 * (transitions/TransitionProvider.tsx) plays these plans with the Web
 * Animations API on a fixed overlay.
 *
 * Model (R2 measured 2026-12-04, docs/motion/V3_AUDIT.md § 2): the overlay
 * COVERS the page (~650 ms, panels staggered ~90 ms, in-out curve), the route
 * changes only once the screen is covered, then the overlay REVEALS the new
 * page (~650 ms). Every duration below is in ms and is scaled by the profile's
 * duration factor, capped so a route change never exceeds the cinematic budget.
 */
import { easings } from "./motion.tokens.ts"
import type { CubicBezier } from "./motion.types.ts"

export const TRANSITION_VARIANTS = [
  "vertical",
  "horizontal",
  "curtain",
  "logo",
  "crossfade",
  "mask",
  "circle",
  "expand",
  "shared",
  "reverse",
  "stagger",
  "split",
] as const

export type TransitionVariant = (typeof TRANSITION_VARIANTS)[number]

export const isTransitionVariant = (value: unknown): value is TransitionVariant =>
  typeof value === "string" && (TRANSITION_VARIANTS as readonly string[]).includes(value)

/** Route timings (ms, before the profile factor). */
export const routeTimings = {
  /** Overlay covering the old page. R2: ~650 ms. */
  cover: 620,
  /** Overlay lifting off the new page. R2: ~640 ms. */
  reveal: 680,
  /** Delay between panels of multi-panel variants. R2: ~90 ms. */
  panelStagger: 80,
  /** Minimum time the screen stays covered (lets the destination label read). */
  hold: 120,
  /** Quick variants (crossfade, back / forward entrance). */
  quick: 360,
  /** Never wait longer than this for the destination before revealing it anyway. */
  contentTimeout: 2500,
  /** Route not committed after this delay: reveal and fall back to a full page load. */
  navigationTimeout: 8000,
  /** Show the navigation progress bar only when the route takes longer than this. */
  progressDelay: 250,
  /** Upper bound of cover + hold + reveal, whatever the profile (brief: ≤ 1 400 ms). */
  budget: 1400,
} as const

/** Easings of route transitions (same curves as the rest of the kit). */
export const routeEasings = {
  /** Panels and masks: in-out (R2 `.wipe`, cubic-bezier(.77,0,.18,1)). */
  panel: easings.mask,
  /** Crossfades and shared-element morphs. */
  morph: easings.expo,
  /** Destination label / logo. */
  label: easings.enter,
} as const

export const cubic = (curve: CubicBezier) => `cubic-bezier(${curve.join(", ")})`

/** Direction of travel: 1 = forward (deeper in the site), -1 = back. */
export type TransitionDirection = 1 | -1

export interface TransitionContext {
  direction: TransitionDirection
  /** Pointer / focus origin in px (circle variant). */
  x: number
  y: number
  /** Viewport size in px. */
  width: number
  height: number
  /** Rectangle of the clicked element (expand variant), viewport px. */
  rect?: { top: number; left: number; width: number; height: number } | null
}

type Keyframes = Keyframe[]

export interface TransitionPlan {
  variant: TransitionVariant
  /** Number of overlay panels used (0…5). */
  panels: number
  /** Show the monogram on the covered screen. */
  logo: boolean
  /** Show the destination title on the covered screen. */
  label: boolean
  /** Keyframes of panel `index` while covering / revealing. */
  cover: (index: number) => Keyframes
  reveal: (index: number) => Keyframes
  /** Delay of panel `index` (ms, before the profile factor). */
  delay: (index: number) => number
  /** Timing (ms, before the profile factor). */
  coverDuration: number
  revealDuration: number
  easing: string
}

const translate = (axis: "X" | "Y", from: number, to: number): Keyframes => [
  { transform: `translate${axis}(${from}%)` },
  { transform: `translate${axis}(${to}%)` },
]

const full = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)"

/**
 * Animation plan of a variant. Only transform, opacity and clip-path are
 * animated (compositor-friendly, no layout).
 */
export function transitionPlan(variant: TransitionVariant, context: TransitionContext): TransitionPlan {
  const d = context.direction
  const base = {
    variant,
    logo: false,
    label: false,
    delay: () => 0,
    coverDuration: routeTimings.cover,
    revealDuration: routeTimings.reveal,
    easing: cubic(routeEasings.panel),
  }
  switch (variant) {
    case "vertical":
    case "reverse": {
      // Forward: rises from the bottom and leaves through the top (R2). Back /
      // "reverse": comes down from the top and leaves through the bottom.
      const dir = variant === "reverse" ? -1 : d
      return { ...base, panels: 1, cover: () => translate("Y", 100 * dir, 0), reveal: () => translate("Y", 0, -100 * dir) }
    }
    case "horizontal":
      return { ...base, panels: 1, cover: () => translate("X", 100 * d, 0), reveal: () => translate("X", 0, -100 * d) }
    case "curtain":
      // R2 rideau: two layers (accent, then surface), the second slightly late.
      return {
        ...base,
        panels: 2,
        label: true,
        cover: () => translate("Y", 100 * d, 0),
        reveal: () => translate("Y", 0, -100 * d),
        delay: (index) => index * routeTimings.panelStagger,
      }
    case "logo":
      return { ...base, panels: 1, logo: true, cover: () => translate("Y", 100 * d, 0), reveal: () => translate("Y", 0, -100 * d) }
    case "crossfade":
      return {
        ...base,
        panels: 1,
        cover: () => [{ opacity: 0 }, { opacity: 1 }],
        reveal: () => [{ opacity: 1 }, { opacity: 0 }],
        coverDuration: routeTimings.quick,
        revealDuration: routeTimings.quick,
        easing: cubic(easings.standard),
      }
    case "mask": {
      // Diagonal blade sweeping across the screen.
      const start = d > 0 ? "polygon(0% 100%, 0% 100%, 0% 100%, 0% 100%)" : "polygon(100% 0%, 100% 0%, 100% 0%, 100% 0%)"
      const enter = d > 0 ? "polygon(0% 0%, 140% 0%, 100% 100%, 0% 100%)" : "polygon(0% 0%, 100% 0%, 100% 100%, -40% 100%)"
      const exit = d > 0 ? "polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)" : "polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)"
      return {
        ...base,
        panels: 1,
        label: true,
        cover: () => [{ clipPath: start }, { clipPath: enter, offset: 0.85 }, { clipPath: full }],
        reveal: () => [{ clipPath: full }, { clipPath: exit }],
      }
    }
    case "circle": {
      const x = Math.round(context.x)
      const y = Math.round(context.y)
      // Radius reaching the farthest corner from the origin.
      const radius = Math.ceil(Math.hypot(Math.max(x, context.width - x), Math.max(y, context.height - y))) + 2
      return {
        ...base,
        panels: 1,
        logo: true,
        cover: () => [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${radius}px at ${x}px ${y}px)` }],
        reveal: () => translate("Y", 0, -100),
      }
    }
    case "stagger":
      // Five columns, each one slightly behind the previous (direction-aware).
      return {
        ...base,
        panels: 5,
        cover: () => translate("Y", 100, 0),
        reveal: () => translate("Y", 0, -100),
        delay: (index) => (d > 0 ? index : 4 - index) * 55,
        coverDuration: routeTimings.cover - 120,
        revealDuration: routeTimings.reveal - 120,
      }
    case "split":
      // Two halves closing from the sides, then opening again.
      return {
        ...base,
        panels: 2,
        logo: true,
        cover: (index) => translate("X", index === 0 ? -100 : 100, 0),
        reveal: (index) => translate("X", 0, index === 0 ? -100 : 100),
      }
    case "expand": {
      // The clicked card grows into the whole screen (no image to carry).
      const r = context.rect
      const from = r
        ? `inset(${Math.max(0, Math.round(r.top))}px ${Math.max(0, Math.round(context.width - r.left - r.width))}px ${Math.max(0, Math.round(context.height - r.top - r.height))}px ${Math.max(0, Math.round(r.left))}px round 12px)`
        : "inset(50% 50% 50% 50% round 12px)"
      return {
        ...base,
        panels: 1,
        cover: () => [{ clipPath: from }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }],
        reveal: () => translate("Y", 0, -100),
      }
    }
    case "shared":
      // The source image does the movement; the panel only fills the screen
      // behind it, then fades away (transitions/SharedElementTransition).
      return {
        ...base,
        panels: 1,
        cover: () => [{ opacity: 0 }, { opacity: 1 }],
        reveal: () => [{ opacity: 1 }, { opacity: 0 }],
        easing: cubic(routeEasings.morph),
      }
  }
}

/**
 * Scales a plan's timings by the profile's duration factor and caps
 * cover + hold + reveal (+ the last panel's delay) at the budget.
 */
export function scaleTimings(plan: TransitionPlan, factor: number) {
  const lastDelay = plan.delay(Math.max(0, plan.panels - 1))
  const raw = (plan.coverDuration + routeTimings.hold + plan.revealDuration + lastDelay) * factor
  const ratio = raw > routeTimings.budget ? routeTimings.budget / raw : 1
  const k = factor * ratio
  return {
    cover: Math.round(plan.coverDuration * k),
    hold: Math.round(routeTimings.hold * k),
    reveal: Math.round(plan.revealDuration * k),
    delay: (index: number) => Math.round(plan.delay(index) * k),
    total: Math.round(raw * ratio),
  }
}

/* ------------------------------------------------------------------ policy */

export interface RouteInfo {
  /** Pathname without locale prefix ("/", "/work", "/work/rh-vedem"). */
  path: string
  locale: string
}

export interface TransitionRequest {
  from: RouteInfo
  to: RouteInfo
  /** Explicit choice on the link (`data-transition`). */
  requested?: string | null
  /** The clicked link carries (or sits inside) a shared visual. */
  hasSharedSource?: boolean
  /** Graphics tier: lightweight devices get the cheapest variant. */
  quality?: "high" | "balanced" | "lightweight" | "reduced"
  /** Order of the main sections, used for the direction of travel. */
  sections?: readonly string[]
  /** Explicit direction on the link (`data-transition-direction`: previous / next project). */
  requestedDirection?: TransitionDirection | null
}

export interface TransitionDecision {
  /** "none": let the router swap the page without overlay. */
  variant: TransitionVariant | "none"
  direction: TransitionDirection
}

/** Main sections in navigation order (same order as the header). */
export const MAIN_SECTIONS = ["/", "/work", "/expertise", "/about", "/contact"] as const

const section = (path: string) => {
  if (path === "/") return "/"
  const first = `/${path.split("/")[1] ?? ""}`
  return first
}

const isCaseStudy = (path: string) => /^\/work\/[^/]+$/.test(path)
const QUIET_PAGES = new Set(["/legal", "/privacy"])

/**
 * Chooses the transition of a navigation. Deterministic: the same pair of
 * pages always gets the same transition (never random), so the movement
 * carries meaning:
 * - card → case study (shared visual): the image expands into the hero;
 * - case study → list: the reverse movement (shared, direction back);
 * - case study → case study: horizontal slide (next project);
 * - home via the logo: the monogram;
 * - contact: a circle opening from the clicked call to action;
 * - main sections: the R2 two-layer curtain, rising when moving forward in
 *   the menu order, coming down when moving back;
 * - language switch, legal pages: a quiet crossfade;
 * - lightweight devices: crossfade only.
 */
export function chooseTransition(request: TransitionRequest): TransitionDecision {
  const decision = decide(request)
  if (request.requestedDirection === 1 || request.requestedDirection === -1) decision.direction = request.requestedDirection
  return decision
}

function decide({ from, to, requested, hasSharedSource, quality, sections = MAIN_SECTIONS }: TransitionRequest): TransitionDecision {
  const order = (path: string) => sections.indexOf(section(path))
  const fromIndex = order(from.path)
  const toIndex = order(to.path)
  let direction: TransitionDirection = toIndex >= 0 && fromIndex >= 0 && toIndex < fromIndex ? -1 : 1
  if (isCaseStudy(from.path) && !isCaseStudy(to.path)) direction = -1

  if (from.path === to.path && from.locale === to.locale) return { variant: "none", direction }
  if (requested === "none") return { variant: "none", direction }
  if (quality === "lightweight") return { variant: "crossfade", direction }
  if (isTransitionVariant(requested)) return { variant: requested, direction }

  if (from.locale !== to.locale) return { variant: "crossfade", direction }
  if (QUIET_PAGES.has(to.path) || QUIET_PAGES.has(from.path)) return { variant: "crossfade", direction }
  if (hasSharedSource && (isCaseStudy(to.path) || isCaseStudy(from.path))) return { variant: "shared", direction }
  if (isCaseStudy(from.path) && isCaseStudy(to.path)) return { variant: "horizontal", direction: 1 }
  if (isCaseStudy(to.path)) return { variant: "expand", direction: 1 }
  if (isCaseStudy(from.path)) return { variant: "reverse", direction: -1 }
  if (to.path === "/") return { variant: "logo", direction: -1 }
  if (to.path === "/contact") return { variant: "circle", direction }
  return { variant: "curtain", direction }
}
