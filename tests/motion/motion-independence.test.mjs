import { test } from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"

const ROOT = new URL("../../app/_components/motion/", import.meta.url).pathname
const ALLOWED_PACKAGES = new Set(["react", "next/navigation"])
// Router-aware adapters (future @paterne/motion-next) may import next/*.
const NEXT_ADAPTERS = new Set([
  "core/MotionObserver.jsx",
  "transitions/PageTransition.jsx",
  "scroll/ToneShift.tsx",
  // V3 orchestrated route transitions (router-aware by nature).
  "transitions/TransitionProvider.tsx",
  "transitions/TransitionLink.tsx",
])
// Optional engines (V2): only their adapter may import them, always lazily,
// so an app using only buttons never loads GSAP or Lenis.
const OPTIONAL_ENGINES = new Map([
  ["engines/gsap-adapter.ts", new Set(["gsap", "gsap/ScrollTrigger"])],
  ["engines/smooth-scroll.tsx", new Set(["lenis"])],
])

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : /\.(tsx?|jsx?)$/.test(name) ? [path] : []
  })
}

test("the Motion Kit never imports application code, data or libraries", () => {
  for (const file of files(ROOT)) {
    const rel = relative(ROOT, file)
    const source = readFileSync(file, "utf8")
    for (const [, spec] of source.matchAll(/(?:from\s+|import\s*\(?\s*)["']([^"']+)["']/g)) {
      if (spec.startsWith(".")) {
        const target = join(file, "..", spec)
        assert.ok(target.startsWith(ROOT), `${rel} imports outside the kit: ${spec}`)
        continue
      }
      if (spec.startsWith("next/")) {
        assert.ok(NEXT_ADAPTERS.has(rel), `${rel} imports ${spec}: only the Next adapters may`)
        continue
      }
      if (OPTIONAL_ENGINES.get(rel)?.has(spec)) {
        assert.match(source, new RegExp(`import\\(\\s*["']${spec.replace("/", "\\/")}["']`), `${rel} must load ${spec} lazily (dynamic import)`)
        continue
      }
      assert.ok(ALLOWED_PACKAGES.has(spec), `${rel} imports a dependency: ${spec}`)
    }
    assert.doesNotMatch(source, /prisma|lib\/db|dictionar|Paterne SEKA|@epitech|veilleur/i, `${rel} contains app data`)
  }
})
