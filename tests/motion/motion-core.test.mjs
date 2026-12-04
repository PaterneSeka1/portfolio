import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import {
  clamp, elementProgress, getProfile, isMotionAllowed, isMotionMode, magneticOffset, mapRange,
  motionBootScript, profileCssVars, revealProps, splitText, toRoman,
} from "../../app/_components/motion/core/motion.utils.ts"
import { motionFamilies, motionProfiles } from "../../app/_components/motion/core/motion.config.ts"
import { durations, easings, staggers, toCssEasing } from "../../app/_components/motion/core/motion.tokens.ts"
import { resolveReveal, revealPresets } from "../../app/_components/motion/core/motion.presets.ts"

test("profiles: every profile is complete and ordered by intensity", () => {
  const names = ["cinematic", "immersive", "premium", "playful", "professional", "functional", "minimal", "reduced"]
  assert.deepEqual(Object.keys(motionProfiles).sort(), [...names, "showcase"].sort())
  for (const name of names) {
    const p = motionProfiles[name]
    assert.equal(p.name, name)
    for (const key of ["duration", "distance", "stagger", "parallax", "pointer"]) {
      assert.ok(p[key] >= 0 && p[key] <= 1, `${name}.${key}`)
    }
  }
  assert.ok(motionProfiles.cinematic.duration > motionProfiles.professional.duration)
  assert.ok(motionProfiles.professional.duration > motionProfiles.minimal.duration)
  assert.ok(motionProfiles.premium.duration > motionProfiles.functional.duration)
  assert.ok(motionProfiles.functional.duration > motionProfiles.minimal.duration)
  assert.equal(motionProfiles.reduced.duration, 0)
  assert.equal(motionProfiles.reduced.ambient, false)
  assert.equal(motionProfiles.minimal.parallax, 0)
})

test("V3 families map onto existing profiles; premium and functional stay light", () => {
  assert.deepEqual(motionFamilies, { cinematic: "showcase", immersive: "immersive", premium: "premium", functional: "functional" })
  for (const profile of Object.values(motionFamilies)) assert.ok(profile in motionProfiles)
  assert.equal(motionProfiles.premium.capabilities.pin, false, "premium never pins a section")
  assert.equal(motionProfiles.premium.capabilities.webgl, false)
  assert.deepEqual(Object.values(motionProfiles.functional.capabilities), [false, false, false, false, false, false])
  assert.equal(motionProfiles.functional.ambient, false, "nothing continuous in business apps")
  assert.equal(motionProfiles.functional.parallax, 0)
})

test("CSS mirror defines the V3 profiles", () => {
  const css = readFileSync(new URL("../../app/_components/motion/styles/motion.css", import.meta.url), "utf8")
  for (const name of ["premium", "functional"]) {
    const block = css.match(new RegExp(`\\[data-motion-profile="${name}"\\]\\s*\\{([^}]*)\\}`))
    assert.ok(block, name)
    assert.match(block[1], new RegExp(`--pm-scale-duration:\\s*${motionProfiles[name].duration}`))
  }
})

test("getProfile falls back to cinematic for unknown names", () => {
  assert.equal(getProfile("nope").name, "cinematic")
  assert.equal(getProfile(undefined).name, "cinematic")
  assert.equal(getProfile("minimal").name, "minimal")
})

test("profileCssVars exposes scale factors as strings", () => {
  assert.deepEqual(profileCssVars(motionProfiles.professional), {
    "--pm-scale-duration": "0.55",
    "--pm-scale-distance": "0.4",
    "--pm-scale-stagger": "0.6",
    "--pm-parallax": "0",
    "--pm-pointer": "0.3",
  })
})

test("motion preference: auto follows the OS, explicit choices win, reduced always wins", () => {
  assert.equal(isMotionAllowed("auto", false), true)
  assert.equal(isMotionAllowed("auto", true), false)
  assert.equal(isMotionAllowed("full", true), true, "explicit full choice")
  assert.equal(isMotionAllowed("reduced", false), false)
  assert.equal(isMotionAllowed("full", false, "reduced"), false, "reduced profile never animates")
  assert.ok(isMotionMode("auto") && !isMotionMode("fast") && !isMotionMode(null))
})

test("tokens follow the documented duration ranges", () => {
  assert.ok(durations.feedback >= 80 && durations.feedback <= 150)
  assert.ok(durations.micro >= 150 && durations.micro <= 250)
  assert.ok(durations.component >= 250 && durations.component <= 450)
  assert.ok(durations.section >= 450 && durations.section <= 800)
  assert.ok(durations.editorial >= 600 && durations.editorial <= 1000)
  assert.ok(durations.cinematic >= 800 && durations.cinematic <= 1400)
  assert.ok(staggers.chars < staggers.words && staggers.words < staggers.items)
  assert.equal(toCssEasing("mask"), "cubic-bezier(0.77, 0, 0.18, 1)")
})

test("CSS tokens mirror the TypeScript tokens", () => {
  const css = readFileSync(new URL("../../app/_components/motion/styles/motion.css", import.meta.url), "utf8")
  for (const [name, value] of Object.entries(durations)) {
    assert.match(css, new RegExp(`--pm-duration-${name}:\\s*${value}ms`), `duration ${name}`)
  }
  for (const [name, value] of Object.entries(easings)) {
    assert.match(css, new RegExp(`--pm-ease-${name}:\\s*cubic-bezier\\(${value.join(",\\s*")}\\)`), `easing ${name}`)
  }
})

test("revealProps builds data attributes and CSS variables", () => {
  assert.deepEqual(revealProps(), { "data-reveal": "fade-up", style: {} })
  const props = revealProps({ variant: "mask", index: 2, duration: 900, delay: 100, intensity: "strong", repeat: true, easing: "mask" })
  assert.equal(props["data-reveal"], "mask")
  assert.equal(props["data-reveal-repeat"], "")
  assert.deepEqual(props.style, {
    "--i": 2, "--reveal-duration": "900ms", "--reveal-delay-base": "100ms",
    "--reveal-ease": "var(--pm-ease-mask)", "--reveal-intensity": 1.8,
  })
})

test("presets resolve and explicit options win", () => {
  assert.equal(resolveReveal("image").variant, "image")
  assert.equal(resolveReveal("image", { duration: 400 }).duration, 400)
  assert.deepEqual(resolveReveal(undefined, { variant: "fade" }), { variant: "fade" })
  for (const preset of Object.values(revealPresets)) assert.ok(preset.variant)
})

test("splitText keeps French non-breaking spaces and accents inside words", () => {
  const tokens = splitText("Réel : l’équipe  « ok »")
  const words = tokens.filter((t) => t.type === "word").map((t) => t.value)
  assert.deepEqual(words, ["Réel :", "l’équipe", "« ok »"])
  assert.deepEqual(tokens.filter((t) => t.type === "word").map((t) => t.index), [0, 1, 2])
  assert.equal(tokens.filter((t) => t.type === "space").length, 2, "runs of spaces collapse")
  assert.deepEqual(splitText("Été").at(0).chars, ["É", "t", "é"])
  assert.deepEqual(splitText(""), [])
})

test("number helpers", () => {
  assert.equal(clamp(2), 1)
  assert.equal(clamp(-1), 0)
  assert.equal(mapRange(50, 0, 100, 0, 10), 5)
  assert.equal(mapRange(500, 0, 100), 1)
  assert.equal(mapRange(1, 1, 1, 3, 4), 3)
  assert.equal(toRoman(4), "IV")
  assert.equal(toRoman(14), "XIV")
  assert.equal(toRoman(0), "0")
})

test("elementProgress for elements crossing and sticky scenes", () => {
  assert.equal(elementProgress(1000, 200, 800), 0, "below the viewport")
  assert.equal(elementProgress(-200, 200, 800), 1, "above the viewport")
  assert.equal(elementProgress(300, 200, 800), 0.5)
  assert.equal(elementProgress(0, 1600, 800, "pin"), 0)
  assert.equal(elementProgress(-400, 1600, 800, "pin"), 0.5)
  assert.equal(elementProgress(-2000, 1600, 800, "pin"), 1)
  assert.equal(elementProgress(-10, 600, 800, "pin"), 1, "scene shorter than the viewport")
  assert.equal(elementProgress(64, 900, 800, "exit"), 0, "hero at rest")
  assert.equal(elementProgress(-450, 900, 800, "exit"), 0.5)
  assert.equal(elementProgress(-2000, 900, 800, "exit"), 1)
})

test("magneticOffset pulls inside the radius only", () => {
  assert.deepEqual(magneticOffset(200, 0, 160, 0.3), { x: 0, y: 0 })
  const near = magneticOffset(40, 0, 160, 0.3)
  assert.ok(near.x > 0 && near.x < 40 * 0.3)
  assert.deepEqual(magneticOffset(10, 10, 0, 0.3), { x: 0, y: 0 })
})

test("boot script sets attributes and survives blocked storage", () => {
  const run = ({ stored, reduced, session, throwing = false }) => {
    const attrs = {}
    const storage = (value) => ({
      getItem: () => { if (throwing) throw new Error("blocked"); return value },
      setItem: () => { if (throwing) throw new Error("blocked") },
    })
    const context = {
      document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v) } },
      window: { matchMedia: () => ({ matches: reduced }) },
      matchMedia: () => ({ matches: reduced }),
      localStorage: storage(stored),
      sessionStorage: storage(session),
    }
    new Function(...Object.keys(context), motionBootScript())(...Object.values(context))
    return attrs
  }
  assert.deepEqual(run({ stored: null, reduced: false, session: null }), { "data-motion": "auto", "data-motion-active": "", "data-intro": "full" })
  assert.deepEqual(run({ stored: null, reduced: false, session: "1" })["data-intro"], "short")
  assert.deepEqual(run({ stored: null, reduced: true, session: null }), { "data-motion": "auto" })
  assert.deepEqual(run({ stored: "full", reduced: true, session: null })["data-motion-active"], "")
  assert.deepEqual(run({ stored: "reduced", reduced: false, session: null }), { "data-motion": "reduced" })
  assert.deepEqual(run({ stored: "weird", reduced: false, session: null })["data-motion"], "auto")
  assert.equal(run({ stored: null, reduced: false, session: null, throwing: true })["data-intro"], "short", "no storage: never a full intro")
})

test("boot script (V2): quality tier and pin from coarse, non-stored signals", () => {
  const run = ({ cores = 8, memory = 8, width = 1440, saveData = false, reduced = false, pin = true }) => {
    const attrs = {}
    const context = {
      document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v) } },
      window: { matchMedia: () => ({ matches: reduced }) },
      matchMedia: () => ({ matches: reduced }),
      localStorage: { getItem: () => null },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { hardwareConcurrency: cores, deviceMemory: memory, connection: { saveData } },
      innerWidth: width,
    }
    new Function(...Object.keys(context), motionBootScript({ pin }))(...Object.values(context))
    return attrs
  }
  assert.equal(run({})["data-motion-quality"], "high")
  assert.equal(run({})["data-pin"], "")
  assert.equal(run({ width: 390 })["data-motion-quality"], "balanced")
  assert.equal(run({ width: 390 })["data-pin"], undefined, "no pinned scenes on phones")
  assert.equal(run({ saveData: true })["data-motion-quality"], "lightweight")
  assert.equal(run({ saveData: true })["data-pin"], undefined)
  assert.equal(run({ pin: false })["data-pin"], undefined)
  assert.equal(run({ reduced: true })["data-motion-quality"], undefined, "reduced motion: no tier, nothing moves")
})
