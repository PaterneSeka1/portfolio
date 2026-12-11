/**
 * Frontières de l'architecture (cahier des charges, section 8) :
 * - aucun module client n'atteint, même indirectement, un module serveur ;
 * - les modules `domain/` restent purs (ni React, ni Next, ni Prisma, ni I/O serveur) ;
 * - une fonctionnalité n'importe pas l'interface interne d'une autre ;
 * - `shared/` et `server/` ne dépendent pas des fonctionnalités.
 */
import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import path from "node:path"

const ROOT = path.resolve(new URL("../", import.meta.url).pathname)
const AREAS = ["app", "features", "shared", "server"]
const EXTS = [".js", ".jsx", ".ts", ".tsx", ".mjs"]

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "generated" || name === "node_modules") continue
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (EXTS.includes(path.extname(p))) out.push(p)
  }
  return out
}

const files = AREAS.flatMap((a) => walk(path.join(ROOT, a)))
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/")
const source = new Map(files.map((f) => [f, readFileSync(f, "utf8")]))

const IMPORT_RE = /(?:^|[^\w.])(?:import|export)\s[^"'`]*?from\s*["']([^"']+)["']|(?:^|[^\w.])import\s*\(?\s*["']([^"']+)["']/gm

function specifiers(file) {
  const code = source.get(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
  return [...code.matchAll(IMPORT_RE)].map((m) => m[1] ?? m[2])
}

function resolve(file, spec) {
  let base
  if (spec.startsWith("@/")) base = path.join(ROOT, spec.slice(2))
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(file), spec)
  else return null
  for (const candidate of [base, ...EXTS.map((e) => base + e), ...EXTS.map((e) => path.join(base, "index" + e))]) {
    if (source.has(candidate)) return candidate
  }
  return null
}

const directive = (file) => /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*["']use (client|server)["']/.exec(source.get(file))?.[1]
const isServerModule = (r) => r.startsWith("server/") || /^features\/[^/]+\/server\//.test(r)

test("lib/ n'existe plus : tout module a une zone (app, features, shared, server)", () => {
  assert.equal(existsSync(path.join(ROOT, "lib")), false)
})

test("aucun module client n'atteint un module serveur ni Prisma", () => {
  const violations = []
  for (const entry of files.filter((f) => directive(f) === "client")) {
    const seen = new Set([entry])
    const stack = [[entry, [rel(entry)]]]
    while (stack.length) {
      const [file, chain] = stack.pop()
      for (const spec of specifiers(file)) {
        if (/^@prisma\/|generated\/prisma|^server-only$|^node:|^(fs|path|crypto)(\/|$)/.test(spec)) {
          violations.push(`${chain.join(" → ")} → ${spec}`)
          continue
        }
        const target = resolve(file, spec)
        if (!target || seen.has(target)) continue
        seen.add(target)
        // Une action serveur importée par un client devient une référence : on ne la suit pas.
        if (directive(target) === "server") continue
        if (isServerModule(rel(target))) violations.push(`${[...chain, rel(target)].join(" → ")}`)
        else stack.push([target, [...chain, rel(target)]])
      }
    }
  }
  assert.deepEqual(violations, [])
})

test("les modules domain/ restent purs", () => {
  const violations = []
  for (const file of files.filter((f) => /^features\/[^/]+\/domain\//.test(rel(f)))) {
    if (directive(file)) violations.push(`${rel(file)} : directive "use ${directive(file)}"`)
    for (const spec of specifiers(file)) {
      const target = resolve(file, spec)
      const bad =
        /^(react|react-dom|next)(\/|$)|^@prisma\/|generated\/prisma|^node:|^(fs|path|crypto)(\/|$)/.test(spec) ||
        (target && (isServerModule(rel(target)) || /\/(components|client)\//.test(rel(target))))
      if (bad) violations.push(`${rel(file)} → ${spec}`)
    }
  }
  assert.deepEqual(violations, [])
})

test("une fonctionnalité n'importe pas l'interface interne d'une autre", () => {
  const violations = []
  for (const file of files.filter((f) => rel(f).startsWith("features/"))) {
    const own = rel(file).split("/")[1]
    for (const spec of specifiers(file)) {
      const target = resolve(file, spec)
      if (!target) continue
      const m = /^features\/([^/]+)\/(components|client)\//.exec(rel(target))
      if (m && m[1] !== own) violations.push(`${rel(file)} → ${rel(target)}`)
    }
  }
  assert.deepEqual(violations, [])
})

test("shared/ et server/ ne dépendent pas des fonctionnalités", () => {
  const violations = []
  for (const file of files.filter((f) => /^(shared|server)\//.test(rel(f)))) {
    for (const spec of specifiers(file)) {
      const target = resolve(file, spec)
      if (target && /^(features|app)\//.test(rel(target))) violations.push(`${rel(file)} → ${rel(target)}`)
    }
  }
  assert.deepEqual(violations, [])
})
