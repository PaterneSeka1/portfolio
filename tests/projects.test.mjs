import { test } from "node:test"
import assert from "node:assert/strict"
import { pickShowcaseProjects, projectHighlights, isPrivateProject } from "@/features/projects/domain/presentation.js"

const project = (slug, extra = {}) => ({ slug, featured: true, visibility: "private", caseStudy: {}, ...extra })

test("projectHighlights prefers the dedicated field and caps its length", () => {
  const p = project("a", { caseStudy: { highlights: ["1", "2", "3", "4", "5"], features: ["f"] } })
  assert.deepEqual(projectHighlights(p), ["1", "2", "3", "4"])
  assert.deepEqual(projectHighlights(p, 2), ["1", "2"])
})

test("projectHighlights falls back to at most three features", () => {
  const p = project("a", { caseStudy: { features: ["f1", "f2", "f3", "f4"] } })
  assert.deepEqual(projectHighlights(p), ["f1", "f2", "f3"])
  assert.deepEqual(projectHighlights(project("b", { caseStudy: null })), [])
})

test("pickShowcaseProjects follows the hero ranks chosen in the admin", () => {
  const projects = [
    project("rh-vedem", { heroRank: 3 }),
    project("scout-ascci", { heroRank: 2 }),
    project("intranet", { heroRank: 1 }),
    project("other", { featured: false }),
  ]
  assert.deepEqual(
    pickShowcaseProjects(projects).map((p) => p.slug),
    ["intranet", "scout-ascci", "rh-vedem"]
  )
})

test("pickShowcaseProjects fills empty or unpublished slots with featured projects", () => {
  // "intranet" (rank 1) is archived: absent from the published list.
  const projects = [project("b", { heroRank: 2 }), project("c"), project("d"), project("e", { featured: false })]
  assert.deepEqual(pickShowcaseProjects(projects).map((p) => p.slug), ["b", "c", "d"])
  assert.deepEqual(pickShowcaseProjects([project("x", { heroRank: 1, featured: false })]).map((p) => p.slug), ["x"], "a hero pick needs no star")
})

test("pickShowcaseProjects ignores projects that are not featured", () => {
  assert.deepEqual(pickShowcaseProjects([project("intranet", { featured: false })]), [])
  assert.deepEqual(pickShowcaseProjects([]), [], "no project at all")
})

test("isPrivateProject", () => {
  assert.equal(isPrivateProject(project("a")), true)
  assert.equal(isPrivateProject(project("a", { visibility: "public" })), false)
})

test("projectGridSlot alternates large, offset and wide cards", async () => {
  const { projectGridSlot } = await import("@/features/projects/domain/presentation.js")
  assert.deepEqual([0, 1, 2].map((i) => projectGridSlot(i, 3).layout), ["tall", "tall", "wide"])
  assert.equal(projectGridSlot(0, 1).layout, "wide", "a lone card is wide")
  assert.equal(projectGridSlot(3, 4).layout, "wide", "a lone last card is wide")
  assert.match(projectGridSlot(1, 2).className, /col-span-5/)
})

test("participationFacts presents participation honestly, in both languages", async () => {
  const { participationFacts } = await import("@/features/projects/domain/presentation.js")
  const p = { participation: "team", periodStart: "2024-02-01T00:00:00Z", periodEnd: null, organization: null }
  assert.deepEqual(participationFacts(p, "fr").map((f) => f.value), ["Projet réalisé en équipe", "févr. 2024 – en cours"])
  assert.deepEqual(participationFacts(p, "en").map((f) => f.value), ["Built within a team", "Feb 2024 – ongoing"])
  assert.deepEqual(participationFacts({ participation: null }, "fr"), [], "nothing invented when unknown")
  assert.equal(participationFacts({ organization: "ASCCI" }, "fr")[0].value, "ASCCI")
})
