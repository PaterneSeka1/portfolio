import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import {
  REGISTRY_CATEGORIES, getRegistryEntry, installPlan, motionRegistry, registryByCategory, searchRegistry,
} from "../../app/_components/motion/registry/motion.registry.ts"
import { motionProfiles } from "../../app/_components/motion/core/motion.config.ts"

const KIT = new URL("../../app/_components/motion/", import.meta.url).pathname
const LAB_DEMOS = new URL("../../app/[locale]/motion-lab/demos.jsx", import.meta.url).pathname

/** Relative imports (static, type-only and dynamic) of a kit file, kit-relative. */
function relativeImports(file) {
  const source = readFileSync(join(KIT, file), "utf8")
  const specs = [
    ...[...source.matchAll(/(?:^|\n)\s*(?:import|export)[^"'\n]*?from\s+["']([^"']+)["']/g)].map((m) => m[1]),
    ...[...source.matchAll(/import\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]),
  ]
  return specs.filter((spec) => spec.startsWith(".")).map((spec) => relative(KIT, join(KIT, dirname(file), spec)))
}

test("registry: at least 40 entries with unique kebab-case ids", () => {
  assert.ok(motionRegistry.length >= 40, `${motionRegistry.length} entries`)
  const ids = motionRegistry.map((entry) => entry.id)
  assert.equal(new Set(ids).size, ids.length, "duplicate id")
  for (const id of ids) assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, id)
})

test("registry: every entry is complete and uses a known category and profile", () => {
  for (const entry of motionRegistry) {
    assert.ok(REGISTRY_CATEGORIES.includes(entry.category), `${entry.id}: category ${entry.category}`)
    for (const key of ["name", "description", "example"]) assert.ok(entry[key]?.length > 3, `${entry.id}.${key}`)
    assert.ok(["v1", "v2", "v3"].includes(entry.since), entry.id)
    assert.ok(["server", "client", "css"].includes(entry.compatibility.rendering), entry.id)
    assert.ok(entry.compatibility.mobile && entry.compatibility.reducedMotion, `${entry.id}: compatibility`)
    assert.ok(entry.files.length + entry.styles.length > 0, `${entry.id}: nothing to install`)
    assert.ok(entry.profiles.length > 0, `${entry.id}: profiles`)
    for (const profile of entry.profiles) assert.ok(profile in motionProfiles, `${entry.id}: profile ${profile}`)
    assert.ok(entry.inspiration.length > 0, `${entry.id}: inspiration`)
    for (const source of entry.inspiration) assert.match(source, /^(R[12]-\d{2}|initiative)$/, `${entry.id}: ${source}`)
    for (const prop of entry.props) assert.ok(prop.name && prop.type && prop.description, `${entry.id}: prop ${prop.name}`)
  }
})

test("registry: declared files and styles exist in the kit", () => {
  for (const entry of motionRegistry) {
    for (const file of [...entry.files, ...entry.styles]) {
      assert.ok(!file.startsWith("/") && !file.includes(".."), `${entry.id}: ${file} must be kit-relative`)
      assert.ok(existsSync(join(KIT, file)), `${entry.id}: missing ${file}`)
    }
    for (const companion of entry.companions) assert.ok(existsSync(join(KIT, companion.split("#")[0])), `${entry.id}: missing ${companion}`)
    if (entry.kind === "component") assert.ok(entry.exportName && entry.files.length, `${entry.id}: component without entry file`)
  }
})

test("registry: files are the complete import closure of the entry point", () => {
  for (const entry of motionRegistry) {
    const declared = new Set(entry.files)
    for (const file of entry.files) {
      if (!/\.(tsx?|jsx?)$/.test(file)) continue
      for (const target of relativeImports(file)) assert.ok(declared.has(target), `${entry.id}: ${file} imports ${target}, not declared`)
    }
  }
})

test("registry: npm dependencies match the imports and never touch the app", () => {
  const known = new Set(["react", "next", "gsap", "lenis"])
  for (const entry of motionRegistry) {
    const { required, optional } = entry.dependencies
    for (const name of [...required, ...optional]) assert.ok(known.has(name), `${entry.id}: unknown dependency ${name}`)
    const text = JSON.stringify(entry)
    assert.doesNotMatch(text, /prisma|@prisma|"lib\/|\.\.\/lib|dictionar|Paterne SEKA/i, `${entry.id} references app code or data`)
    const packages = new Set(
      entry.files
        .filter((file) => /\.(tsx?|jsx?)$/.test(file))
        .flatMap((file) => [...readFileSync(join(KIT, file), "utf8").matchAll(/(?:from\s+|import\(\s*)["']([^"'./][^"']*)["']/g)].map((m) => m[1].split("/")[0])),
    )
    for (const name of packages) {
      if (name === "react") continue
      assert.ok(required.includes(name) || optional.includes(name), `${entry.id}: imports ${name} but does not declare it`)
    }
    if (required.includes("gsap")) assert.ok(entry.licenses.some((l) => /no-charge/.test(l.license)), `${entry.id}: GSAP licence`)
    if (required.includes("lenis")) assert.ok(entry.licenses.some((l) => l.name === "Lenis" && l.license === "MIT"), `${entry.id}: Lenis licence`)
    assert.ok(entry.licenses.some((l) => l.name === "Paterne Motion Kit" && l.license === "MIT"), `${entry.id}: kit licence`)
  }
})

test("registry helpers: lookup, grouping, search and install plan", () => {
  assert.equal(getRegistryEntry("magnetic-button")?.name, "MagneticButton")
  assert.equal(getRegistryEntry("nope"), undefined)
  const groups = registryByCategory()
  assert.deepEqual(groups.map((g) => g.category), REGISTRY_CATEGORIES.filter((c) => motionRegistry.some((e) => e.category === c)))
  assert.equal(groups.reduce((n, g) => n + g.entries.length, 0), motionRegistry.length)
  assert.deepEqual(searchRegistry("gsap").map((e) => e.id).sort(), motionRegistry.filter((e) => [...e.dependencies.required, ...e.dependencies.optional].includes("gsap") || /gsap/i.test(e.description)).map((e) => e.id).sort())
  assert.ok(searchRegistry("lumiere").some((e) => e.id === "spotlight-card"), "accent-insensitive")
  assert.equal(searchRegistry("  ").length, motionRegistry.length)
  const plan = installPlan(getRegistryEntry("scroll-sequence"))
  assert.equal(plan.command, "npx paterne-motion add scroll-sequence")
  assert.deepEqual(plan.packages, ["gsap"])
  assert.ok(plan.files.includes("scenes/sequence.ts") && plan.files.includes("styles/scenes.css"))
})

test("Motion Lab: every registry entry has a demo (or is documented as global)", () => {
  const source = readFileSync(LAB_DEMOS, "utf8")
  for (const entry of motionRegistry) {
    const key = new RegExp(`^\\s+(?:"${entry.id}"|${entry.id.replace(/-/g, "_")}):\\s*\\{`, "m")
    assert.match(source, key, `no demo entry for ${entry.id}`)
  }
})
