import { test } from "node:test"
import assert from "node:assert/strict"
import {
  sanitizeFrench,
  projectFieldsFromAi,
  isSafePublicUrl,
  htmlToSiteText,
  summarizeManifests,
  readmeForPrompt,
  generateProjectText,
  FR_SCHEMA,
} from "@/features/ai/server/project-draft.js"

test("AI output is clamped, enum-checked and stripped of internal addresses", () => {
  const fr = sanitizeFrench({
    title: "Nikola Tesla Académie",
    summary: "trop court",
    category: "spaceship",
    technologies: ["Next.js", "Next.js", "React", "CSS", "Shell"],
    seoTitle: "x".repeat(120),
    seoDescription: "Description",
    caseStudy: {
      headline: "Apprendre l'histoire de Tesla",
      solution: "Un site éducatif interactif. Le serveur tourne sur 192.168.1.10. Il est déployé sur Vercel.",
      highlights: ["Quiz interactif"],
      features: ["- Quiz interactif.", "Frise chronologique", "Quiz interactif"],
      architectureDiagram: "Navigateur | React\nHébergement | Vercel",
      results: [],
    },
  })
  assert.equal(fr.summary, "", "a summary under 20 characters is dropped")
  assert.equal(fr.category, null)
  assert.deepEqual(fr.technologies, ["Next.js", "React"])
  assert.ok(fr.seoTitle.length <= 70)
  assert.ok(!fr.caseStudy.solution.includes("192.168"), "sentence with an IP removed")
  assert.match(fr.caseStudy.solution, /Vercel/)
  assert.equal(fr.caseStudy.highlights, undefined, "a single highlight is not enough")
  assert.deepEqual(fr.caseStudy.features, ["Quiz interactif", "Frise chronologique"])
  assert.equal(fr.caseStudy.results, undefined)
})

test("filling an existing project never replaces what the admin wrote", () => {
  const current = {
    title: "Tesla",
    summary: "",
    technologies: [],
    seoTitle: "Mon titre",
    seoDescription: null,
    caseStudy: { headline: "Écrit à la main", features: [] },
    en: { title: "Tesla" },
  }
  const fr = {
    title: "Nikola Tesla Académie",
    summary: "Site éducatif consacré à Nikola Tesla, pensé pour les élèves et les curieux.",
    category: "website",
    technologies: ["Next.js"],
    seoTitle: "Titre IA",
    seoDescription: "Description IA",
    caseStudy: { headline: "Titre IA", features: ["Quiz"], solution: "Solution IA." },
  }
  const en = { title: "Nikola Tesla Academy", summary: "Educational website about Nikola Tesla for students.", ctaLabel: "Let's talk", seoTitle: "", seoDescription: "", caseStudy: { solution: "AI solution." } }
  const data = projectFieldsFromAi(current, { fr, en }, { onlyEmpty: true })
  assert.equal(data.title, undefined, "title untouched")
  assert.equal(data.category, undefined, "category untouched")
  assert.equal(data.seoTitle, undefined, "filled SEO title kept")
  assert.equal(data.summary, fr.summary)
  assert.equal(data.seoDescription, "Description IA")
  assert.equal(data.caseStudy.headline, "Écrit à la main")
  assert.deepEqual(data.caseStudy.features, ["Quiz"])
  assert.equal(data.en.title, "Tesla", "English title kept")
  assert.equal(data.en.summary, en.summary)
  assert.deepEqual(data.en.technologies, ["Next.js"])
})

test("at creation the AI text replaces the factual draft", () => {
  const draft = { title: "Tesla", summary: "", category: "business", technologies: ["TypeScript"], caseStudy: { features: ["Quiz"] }, en: null }
  const data = projectFieldsFromAi(draft, { fr: sanitizeFrench({ title: "Nikola Tesla Académie", summary: "Site éducatif consacré à Nikola Tesla et à ses inventions.", category: "website", technologies: ["Next.js"], seoTitle: "", seoDescription: "", caseStudy: {} }), en: null })
  assert.equal(data.title, "Nikola Tesla Académie")
  assert.equal(data.category, "website")
  // Audit ADM-07: technologies verified from the repositories are kept alongside the model's list.
  assert.deepEqual(data.technologies, ["Next.js", "TypeScript"])
})

test("only public https sites are fetched", () => {
  assert.ok(isSafePublicUrl("https://nikola-tesla-academie.vercel.app"))
  for (const url of ["http://example.com", "https://127.0.0.1", "https://localhost", "https://intranet.corp", "https://[::1]/", "https://user:pw@example.com", "https://example.com:8080", "javascript:alert(1)"]) {
    assert.equal(isSafePublicUrl(url), false, url)
  }
})

test("site text keeps title, description and visible text, never scripts", () => {
  const site = htmlToSiteText(`<html><head><title>Tesla &amp; co</title><meta name="description" content="Découvrez Tesla"><script>steal()</script></head>
    <body><h1>Bienvenue</h1><p>Quiz sur les inventions</p><style>.a{}</style></body></html>`)
  assert.equal(site.title, "Tesla & co")
  assert.equal(site.description, "Découvrez Tesla")
  assert.match(site.text, /Quiz sur les inventions/)
  assert.ok(!site.text.includes("steal"))
})

test("manifests are reduced to names, README to safe plain text", () => {
  const summary = summarizeManifests({ "package.json": JSON.stringify({ name: "tesla", dependencies: { next: "16" }, scripts: { dev: "next dev" } }), "prisma/schema.prisma": "model User {\n}\nmodel Quiz {\n}", Dockerfile: "FROM node" })
  assert.deepEqual(summary["package.json"].dependencies, ["next"])
  assert.deepEqual(summary["prisma/schema.prisma"].models, ["User", "Quiz"])
  assert.equal(summary.Dockerfile, "présent")
  const readme = readmeForPrompt("# Tesla\nUn site éducatif.\n```bash\nnpm i\n```\nAPI_KEY=abc123\nConnexion sur http://localhost:3000")
  assert.match(readme, /Un site éducatif/)
  assert.ok(!/abc123|localhost|npm i/.test(readme))
})

test("the French schema is strict (every property required, no extra keys)", () => {
  const check = (schema) => {
    if (schema.type !== "object") return
    assert.equal(schema.additionalProperties, false)
    assert.deepEqual([...schema.required].sort(), Object.keys(schema.properties).sort())
    Object.values(schema.properties).forEach(check)
  }
  check(FR_SCHEMA)
})

test("an AI failure falls back cleanly with a readable warning", async () => {
  const failing = async () => {
    throw new Error("Limite de requêtes Groq atteinte")
  }
  const sources = { fresh: {}, readmeText: "", site: null, manifests: {}, tree: [], stack: [], layers: {}, languages: null }
  const result = await generateProjectText({ repo: { fullName: "a/b" }, sources, base: { contexts: [] }, owned: true, ai: failing })
  assert.equal(result.fr, null)
  assert.match(result.warning, /Limite de requêtes Groq/)
  let calls = 0
  const partial = async () => {
    calls += 1
    if (calls === 2) throw new Error("quota")
    return { title: "T", summary: "Un résumé suffisamment long pour être gardé.", category: "website", technologies: [], seoTitle: "", seoDescription: "", caseStudy: {} }
  }
  const second = await generateProjectText({ repo: { fullName: "a/b" }, sources, base: { contexts: [] }, owned: true, ai: partial })
  assert.ok(second.fr && second.en === null)
  assert.match(second.warning, /Traduire/)
})

test("monorepo manifests are merged for the stack detector", async () => {
  const { mergePackageManifests } = await import("@/features/ai/server/project-draft.js")
  const files = mergePackageManifests({
    "package.json": JSON.stringify({ devDependencies: { typescript: "5" } }),
    "apps/api/package.json": JSON.stringify({ dependencies: { "@nestjs/core": "11", "@prisma/client": "7" } }),
    "apps/web/package.json": JSON.stringify({ dependencies: { next: "16", react: "19" } }),
  })
  const merged = JSON.parse(files["package.json"])
  assert.deepEqual(Object.keys(merged.dependencies).sort(), ["@nestjs/core", "@prisma/client", "next", "react"])
  assert.ok(merged.devDependencies.typescript)
  assert.ok(files["apps/api/package.json"], "originals kept for the prompt summary")
})
