import { test } from "node:test"
import assert from "node:assert/strict"
import {
  TRANSITION_VARIANTS, chooseTransition, isTransitionVariant, routeTimings, scaleTimings, transitionPlan,
} from "../../app/_components/motion/core/motion.transitions.ts"

const fr = (path) => ({ path, locale: "fr" })
const ctx = { direction: 1, x: 200, y: 100, width: 1440, height: 900 }

test("twelve variants, each with a complete, compositor-only plan", () => {
  assert.equal(TRANSITION_VARIANTS.length, 12)
  const allowed = new Set(["transform", "opacity", "clipPath", "offset"])
  for (const variant of TRANSITION_VARIANTS) {
    for (const direction of [1, -1]) {
      const plan = transitionPlan(variant, { ...ctx, direction })
      assert.equal(plan.variant, variant)
      assert.ok(plan.panels >= 1 && plan.panels <= 5, `${variant}: panels`)
      for (let i = 0; i < plan.panels; i++) {
        for (const frames of [plan.cover(i), plan.reveal(i)]) {
          assert.ok(frames.length >= 2, `${variant}: keyframes`)
          for (const frame of frames) for (const key of Object.keys(frame)) assert.ok(allowed.has(key), `${variant}: animates ${key}`)
        }
        assert.ok(plan.delay(i) >= 0)
      }
    }
  }
})

test("directional variants mirror themselves when going back", () => {
  const forward = transitionPlan("vertical", { ...ctx, direction: 1 }).cover(0)[0].transform
  const back = transitionPlan("vertical", { ...ctx, direction: -1 }).cover(0)[0].transform
  assert.equal(forward, "translateY(100%)", "forward rises from the bottom (R2)")
  assert.equal(back, "translateY(-100%)")
  assert.equal(transitionPlan("reverse", ctx).cover(0)[0].transform, "translateY(-100%)", "reverse always comes from the top")
})

test("circle reaches the farthest corner from the click", () => {
  const plan = transitionPlan("circle", { ...ctx, x: 0, y: 0 })
  const end = plan.cover(0)[1].clipPath
  const radius = Number(end.match(/circle\((\d+)px/)[1])
  assert.ok(radius >= Math.hypot(1440, 900), end)
})

test("timings: scaled by the profile, never above the cinematic budget", () => {
  for (const variant of TRANSITION_VARIANTS) {
    for (const factor of [0.45, 1, 1.1, 2]) {
      const plan = transitionPlan(variant, ctx)
      const t = scaleTimings(plan, factor)
      assert.ok(t.total <= routeTimings.budget, `${variant} × ${factor}: ${t.total} ms`)
      assert.ok(t.cover > 0 && t.reveal > 0)
    }
  }
  const curtain = scaleTimings(transitionPlan("curtain", ctx), 1.1)
  assert.ok(curtain.cover >= 500 && curtain.cover <= 760, `cover close to R2's ~650 ms: ${curtain.cover}`)
})

test("policy is deterministic and meaningful", () => {
  const pick = (from, to, extra = {}) => chooseTransition({ from: fr(from), to: fr(to), ...extra })
  assert.deepEqual(pick("/", "/work"), { variant: "curtain", direction: 1 })
  assert.deepEqual(pick("/about", "/work"), { variant: "curtain", direction: -1 }, "back in menu order")
  assert.deepEqual(pick("/work", "/"), { variant: "logo", direction: -1 })
  assert.equal(pick("/", "/contact").variant, "circle")
  assert.deepEqual(pick("/work", "/work/rh-vedem", { hasSharedSource: true }), { variant: "shared", direction: 1 })
  assert.deepEqual(pick("/work/rh-vedem", "/work", { hasSharedSource: true }), { variant: "shared", direction: -1 })
  assert.equal(pick("/work", "/work/rh-vedem").variant, "expand", "no visual clicked: the overlay expands")
  assert.deepEqual(pick("/work/rh-vedem", "/about"), { variant: "reverse", direction: -1 })
  assert.deepEqual(pick("/work/a", "/work/b"), { variant: "horizontal", direction: 1 })
  assert.deepEqual(pick("/work/b", "/work/a", { requestedDirection: -1 }), { variant: "horizontal", direction: -1 }, "previous project")
  assert.equal(pick("/", "/legal").variant, "crossfade")
  assert.equal(chooseTransition({ from: fr("/work"), to: { path: "/work", locale: "en" } }).variant, "crossfade", "language switch")
  for (let i = 0; i < 5; i++) assert.deepEqual(pick("/", "/about"), pick("/", "/about"), "never random")
})

test("policy guards: same page, explicit choice, lightweight devices", () => {
  assert.equal(chooseTransition({ from: fr("/about"), to: fr("/about") }).variant, "none", "query / hash change on the same page")
  assert.equal(chooseTransition({ from: fr("/"), to: fr("/about"), requested: "none" }).variant, "none")
  assert.equal(chooseTransition({ from: fr("/"), to: fr("/about"), requested: "split" }).variant, "split")
  assert.equal(chooseTransition({ from: fr("/"), to: fr("/about"), requested: "nonsense" }).variant, "curtain", "unknown values are ignored")
  assert.equal(chooseTransition({ from: fr("/"), to: fr("/work/x"), hasSharedSource: true, quality: "lightweight" }).variant, "crossfade")
  assert.ok(isTransitionVariant("mask") && !isTransitionVariant("fade"))
})
