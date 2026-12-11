import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { motionProfiles } from "../../app/_components/motion/core/motion.config.ts"
import { detectQuality, qualitySettings, PIN_MIN_WIDTH } from "../../app/_components/motion/core/motion.quality.ts"
import { normaliseVelocity, stepVelocity, VELOCITY_MAX } from "../../app/_components/motion/core/motion.velocity.ts"
import { parseSeq, seq, seqMarkers } from "../../app/_components/motion/scenes/sequence.ts"
import { motionBootScript } from "../../app/_components/motion/core/motion.utils.ts"

const { showcase, cinematic, professional, reduced } = motionProfiles

test("seven profiles; showcase unlocks real capabilities, V1 profiles keep theirs off", () => {
  assert.equal(Object.keys(motionProfiles).length, 7)
  assert.deepEqual(showcase.capabilities, { pin: true, scrub: true, velocity: true, webgl: true, smoothScroll: true, depth: true })
  assert.equal(cinematic.capabilities.pin, false)
  assert.equal(cinematic.capabilities.webgl, false)
  for (const name of ["professional", "minimal", "reduced"]) {
    assert.ok(Object.values(motionProfiles[name].capabilities).every((value) => value === false), name)
  }
  assert.ok(showcase.distance > cinematic.distance, "showcase moves further")
})

test("CSS mirror defines the showcase profile", () => {
  const css = readFileSync(new URL("../../app/_components/motion/styles/motion.css", import.meta.url), "utf8")
  assert.match(css, /\[data-motion-profile="showcase"\]\s*\{[^}]*--pm-scale-duration:\s*1\.1/)
  assert.match(css, /--pm-scale-distance:\s*1\.4/)
})

test("quality: reduced motion wins, weak devices get lightweight, phones are not downgraded by default", () => {
  const strong = { motionAllowed: true, cores: 8, memory: 8, webgl: true, width: 1440 }
  assert.equal(detectQuality({ ...strong, motionAllowed: false }, showcase), "reduced")
  assert.equal(detectQuality(strong, reduced), "reduced")
  assert.equal(detectQuality(strong, showcase), "high")
  assert.equal(detectQuality({ ...strong, saveData: true }, showcase), "lightweight")
  assert.equal(detectQuality({ ...strong, cores: 2 }, showcase), "lightweight")
  assert.equal(detectQuality({ ...strong, width: 390 }, showcase), "balanced", "a capable phone keeps the scenes")
  assert.equal(detectQuality({ ...strong, webgl: false }, showcase), "balanced")
  assert.equal(detectQuality(strong, professional), "balanced", "no WebGL capability → never high")
})

test("quality settings: pin only on wide screens, WebGL only when the profile allows it", () => {
  const high = qualitySettings("high", showcase, { width: 1440, finePointer: true })
  assert.equal(high.pin, true)
  assert.equal(high.webgl, true)
  assert.equal(high.smoothScroll, true)
  assert.equal(qualitySettings("high", showcase, { width: PIN_MIN_WIDTH - 1 }).pin, false)
  assert.equal(qualitySettings("balanced", showcase, { width: 390, finePointer: false }).smoothScroll, false, "touch scrolling stays native")
  assert.equal(qualitySettings("high", cinematic, { width: 1440 }).webgl, false)
  const light = qualitySettings("lightweight", showcase, { width: 1440 })
  assert.deepEqual([light.webgl, light.pin, light.smoothScroll], [false, false, false])
  assert.equal(qualitySettings("reduced", showcase).particles, 0)
})

test("velocity: smoothed, signed, normalised and back to rest", () => {
  let v = 0
  for (let i = 0; i < 30; i++) v = stepVelocity(v, 40)
  assert.ok(v > 39 && v <= 40)
  assert.equal(normaliseVelocity(VELOCITY_MAX * 2), 1)
  assert.equal(normaliseVelocity(-VELOCITY_MAX * 2), -1)
  for (let i = 0; i < 80; i++) v = stepVelocity(v, 0)
  assert.ok(Math.abs(v) < 0.01, "decays to rest when the scroll stops")
})

test("seq(): serialisable steps, validated parsing, sorted markers", () => {
  const props = seq([{ at: 0.5, dur: 0.2, to: { opacity: 0 }, label: "b" }, { at: 0.1, from: { y: 10 }, label: "a" }], { initial: "hidden" })
  assert.equal(props["data-seq-initial"], "hidden")
  const steps = parseSeq(props["data-seq"])
  assert.equal(steps.length, 2)
  assert.deepEqual(seqMarkers(steps).map((m) => m.label), ["a", "b"])
  assert.deepEqual(parseSeq("not json"), [])
  assert.deepEqual(parseSeq(JSON.stringify([{ at: 2, to: { x: 1 } }, { at: 0.2 }])), [], "out of range or empty steps are dropped")
})

test("boot script: quality and pin attributes before first paint", () => {
  const withPin = motionBootScript({ pin: true })
  assert.match(withPin, /data-motion-quality/)
  assert.match(withPin, /data-pin/)
  assert.doesNotMatch(motionBootScript(), /data-pin/, "pin is opt-in")
  assert.doesNotThrow(() => new Function(withPin))
})

test("audit M5: WebGL detected as unavailable is never re-enabled by the tier", () => {
  const profile = motionProfiles.showcase
  const signals = { motionAllowed: true, webgl: false, cores: 8, memory: 8, width: 1440, finePointer: true }
  const tier = detectQuality(signals, profile)
  const settings = qualitySettings(tier, profile, signals)
  assert.equal(tier, "balanced", "non-WebGL animations keep the balanced tier")
  assert.equal(settings.webgl, false)
  assert.equal(qualitySettings("high", profile, { ...signals, webgl: true }).webgl, true)
})
