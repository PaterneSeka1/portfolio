import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import { Client } from "pg"
import "dotenv/config"

/**
 * Editorial journeys of the GitHub integration, end to end, on a LOCAL
 * database (never production). GitHub itself is not called: candidates are
 * inserted as the sync would have stored them (the sync engine has its own
 * integration test with a fake GitHub API).
 * Needs ADMIN_EMAIL / ADMIN_PASSWORD of the local admin and DATABASE_URL.
 */
test.describe.configure({ mode: "serial" })
test.skip(({ isMobile }) => isMobile, "Parcours d’administration exécutés une fois (desktop).")
test.skip(!process.env.DATABASE_URL || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD, "Base locale et identifiants admin requis")

const PREFIX = "zze2e"
const db = () => new Client({ connectionString: process.env.DATABASE_URL })
let heroBackup: { id: string; heroRank: number | null }[] = []

async function sql(text: string, values: unknown[] = []) {
  const client = db()
  await client.connect()
  try {
    return await client.query(text, values)
  } finally {
    await client.end()
  }
}

/** Minimal valid PNG (1×1) so that real-type checks and sharp accept it. */
function png(): Buffer {
  return Buffer.from(
    "89504e470d0a1a0a0000000d4948445200000001000000010806000000" + "1f15c4890000000d49444154789c6360f8cfc0f01f0005fe02fea7d6a4c80000000049454e44ae426082",
    "hex"
  )
}

async function seedCandidate(
  name: string,
  {
    qualification = "personal",
    state = "new",
    isPrivate = false,
    owner = "e2e-owner",
    stack = "{Next.js,Prisma,PostgreSQL}",
    description = "Plateforme de démonstration générée pour les tests de bout en bout.",
  } = {}
) {
  const repoId = `${PREFIX}-repo-${name}`
  await sql(
    `INSERT INTO "GitHubRepository" ("id","githubId","name","fullName","ownerLogin","ownerType","description","htmlUrl","isPrivate","topics","detectedStack","readmeFeatures","lastSeenAt","createdAt","updatedAt","needsEnrich")
     VALUES ($1,$2,$3,$4,$8,'User',$5,$6,$7,'{}',$9,'{Tableau de bord temps réel,Exports PDF,Droits par rôle}',now(),now(),now(),false)`,
    [repoId, `990${Math.floor(Math.random() * 1e6)}`, `${PREFIX}-${name}`, `${owner}/${PREFIX}-${name}`, description, `https://github.com/${owner}/${PREFIX}-${name}`, isPrivate, owner, stack]
  )
  await sql(
    `INSERT INTO "ProjectDiscovery" ("id","repositoryId","state","qualification","score","reasons","firstSeenAt","updatedAt")
     VALUES ($1,$2,$3,$4,80,$5,now(),now())`,
    [`${PREFIX}-disc-${name}`, repoId, state, qualification, JSON.stringify([{ code: "owner", text: "Dépôt dont vous êtes propriétaire (e2e-owner)." }])]
  )
  return repoId
}

async function cleanup() {
  await sql(`DELETE FROM "GitHubAccount" WHERE "githubId" = '990e2e'`)
  await sql(`DELETE FROM "Project" WHERE "slug" LIKE '${PREFIX}%'`)
  await sql(`DELETE FROM "GitHubRepository" WHERE "name" LIKE '${PREFIX}%'`)
}

async function login(page: Page) {
  await page.goto("/admin/login")
  await page.getByLabel("E-mail").fill(process.env.ADMIN_EMAIL!)
  await page.locator('input[name="password"]').fill(process.env.ADMIN_PASSWORD!)
  await page.getByRole("button", { name: /Se connecter|Connexion/ }).click()
  await page.waitForURL(/\/admin(\/)?$/)
}

// Fixtures are shared: only the desktop project (where the journeys run) may create or remove them.
const isDesktop = (info: { project: { name: string } }) => info.project.name === "desktop"

test.beforeAll(async ({}, info) => {
  if (!isDesktop(info)) return
  await cleanup()
  heroBackup = (await sql(`SELECT "id","heroRank" FROM "Project" WHERE "heroRank" IS NOT NULL`)).rows
  // Identity of the connected account: ownership is proven by it (no real token needed, GitHub is not called).
  await sql(`INSERT INTO "GitHubAccount" ("id","githubId","login","authType","status","isPrimary","createdAt","updatedAt") VALUES ('${PREFIX}-account','990e2e','e2e-owner','personal_token','revoked',false,now(),now())`)
  await seedCandidate("crm")
  await seedCandidate("lab", { qualification: "unproven", state: "candidate" })
  // Parcours 4: one application split into two repositories.
  await seedCandidate("shop-frontend", { stack: "{Next.js,Tailwind CSS}", description: "Interface de la boutique de démonstration pour les tests." })
  await seedCandidate("shop-backend", { stack: "{NestJS,PostgreSQL}", description: "API de la boutique de démonstration pour les tests." })
  // Parcours 2: a repository owned by someone else, with a merged pull request of the account.
  const external = await seedCandidate("oss", { owner: "someone-else", qualification: "integrated", description: "Bibliothèque open source maintenue par une autre personne." })
  await sql(
    `INSERT INTO "GitHubContribution" ("id","accountId","repositoryId","kind","count","firstAt","lastAt","fetchedAt") VALUES ($1,'${PREFIX}-account',$2,'pull_request_merged',2,'2024-03-01','2024-06-01',now())`,
    [`${PREFIX}-contrib-oss`, external]
  )
})

test.afterAll(async ({}, info) => {
  if (!isDesktop(info)) return
  await cleanup()
  await sql(`UPDATE "Project" SET "heroRank" = NULL WHERE "heroRank" IS NOT NULL`)
  for (const row of heroBackup) await sql(`UPDATE "Project" SET "heroRank" = $2 WHERE "id" = $1`, [row.id, row.heroRank])
})

test("parcours 1 — projet détecté, fiche préremplie, captures privées, publication", async ({ page, request }) => {
  await login(page)
  await page.goto("/admin/projets?vue=detectes")
  const card = page.locator("li", { hasText: `e2e-owner/${PREFIX}-crm` }).first()
  await expect(card).toBeVisible()
  await card.getByText("Pourquoi ce dépôt apparaît-il ?").click()
  await expect(card.getByText("Dépôt dont vous êtes propriétaire")).toBeVisible()

  await card.getByRole("button", { name: "Créer la fiche" }).click()
  await page.waitForURL(/\/admin\/projets\/[a-z0-9]+/)
  await expect(page.locator('input[name="title"]')).toHaveValue(/Zze2e Crm/i)
  await expect(page.locator('textarea[name="summary"]')).toHaveValue(/Plateforme de démonstration/)
  const slug = await page.locator('input[name="slug"]').inputValue()
  expect((await request.get(`/work/${slug}`)).status()).toBe(404)

  // Several screenshots at once.
  await page.locator('input[type="file"][multiple]').setInputFiles([
    { name: "a.png", mimeType: "image/png", buffer: png() },
    { name: "b.png", mimeType: "image/png", buffer: png() },
  ])
  await expect(page.getByText("Privée tant que non publiée")).toHaveCount(2, { timeout: 20_000 })

  const image = await sql(`SELECT i."id" FROM "ProjectImage" i JOIN "Project" p ON p."id" = i."projectId" WHERE p."slug" = $1 ORDER BY i."order" LIMIT 1`, [slug])
  const imageId = image.rows[0].id
  const anonymous = await page.context().browser()!.newContext({ baseURL: new URL(page.url()).origin })
  expect((await anonymous.request.get(`/api/media/project/${imageId}/p`)).status(), "draft screenshot is private").toBe(404)

  await page.getByRole("button", { name: "Publier", exact: true }).click()
  await expect(page.getByText(/Réalisation publiée|Modifications publiées/).first()).toBeVisible({ timeout: 15_000 })
  expect((await anonymous.request.get(`/work/${slug}`)).status()).toBe(200)
  expect((await anonymous.request.get(`/en/work/${slug}`)).status()).toBe(200)
  expect((await anonymous.request.get(`/api/media/project/${imageId}/p`)).status(), "published screenshot is public").toBe(200)
  const sitemap = await (await anonymous.request.get("/sitemap.xml")).text()
  expect(sitemap).toContain(`/work/${slug}`)

  // The media library lists private screenshots without exposing their storage reference.
  await page.goto("/admin/medias")
  await page.getByRole("tab", { name: /Captures des réalisations/ }).click().catch(() => {})
  await expect(page.locator(`img[src*="${imageId}"]`).first()).toBeAttached()
  expect(await page.content()).not.toContain("private:")

  // Unpublishing makes the screenshot private again.
  await sql(`UPDATE "Project" SET "status" = 'draft' WHERE "slug" = $1`, [slug])
  expect((await anonymous.request.get(`/api/media/project/${imageId}/p`)).status()).toBe(404)
  await sql(`UPDATE "Project" SET "status" = 'published' WHERE "slug" = $1`, [slug])
  await anonymous.close()
})

test("parcours 5 — modifier une fiche publiée sans toucher la version en ligne", async ({ page, request }) => {
  await login(page)
  const { rows } = await sql(`SELECT "id","slug" FROM "Project" WHERE "slug" LIKE '${PREFIX}%' LIMIT 1`)
  const { id, slug } = rows[0]
  await page.goto(`/admin/projets/${id}`)
  await page.locator('textarea[name="summary"]').fill("Nouvelle description en préparation, pas encore validée pour le site public.")
  await page.getByRole("button", { name: /Enregistrer le brouillon/ }).click()
  await expect(page.getByText(/version en ligne n'a pas changé/).first()).toBeVisible({ timeout: 15_000 })

  const live = await (await request.get(`/work/${slug}`)).text()
  expect(live).not.toContain("Nouvelle description en préparation")
  expect(live).toContain("Plateforme de démonstration")

  await page.goto(`/work/${slug}?preview=1`)
  await expect(page.getByText("Nouvelle description en préparation").first()).toBeVisible()

  await page.goto(`/admin/projets/${id}`)
  await expect(page.getByText(/Modifications en attente/)).toBeVisible()
  await page.getByRole("button", { name: /Publier les modifications/ }).click()
  await expect(page.getByText("Modifications publiées.").first()).toBeVisible({ timeout: 15_000 })
  expect(await (await request.get(`/work/${slug}`)).text()).toContain("Nouvelle description en préparation")
})

test("parcours 3 — projet privé : publication bloquée sans confirmation", async ({ page, request }) => {
  await login(page)
  const { rows } = await sql(`SELECT "id","slug" FROM "Project" WHERE "slug" LIKE '${PREFIX}%' LIMIT 1`)
  await sql(`UPDATE "Project" SET "status" = 'draft', "visibility" = 'private', "organization" = 'Client confidentiel', "disclosureConfirmedAt" = NULL WHERE "id" = $1`, [rows[0].id])
  await page.goto(`/admin/projets/${rows[0].id}`)
  await page.getByRole("button", { name: "Publier", exact: true }).click()
  await expect(page.getByRole("alert").filter({ hasText: "confirmez que vous êtes autorisé" })).toBeVisible({ timeout: 15_000 })
  expect((await request.get(`/work/${rows[0].slug}`)).status()).toBe(404)

  await page.getByText("Je confirme pouvoir présenter ce projet").click()
  await page.getByRole("button", { name: "Publier", exact: true }).click()
  await expect(page.getByText("Réalisation publiée.").first()).toBeVisible({ timeout: 15_000 })
  const html = await (await request.get(`/work/${rows[0].slug}`)).text()
  expect(html, "organisation hidden by default").not.toContain("Client confidentiel")
})

test("parcours 6 — ignorer puis restaurer un candidat", async ({ page }) => {
  await login(page)
  await page.goto("/admin/projets?vue=detectes")
  await page.getByRole("tab", { name: /Accès sans contribution/ }).click()
  const card = page.locator("li", { hasText: `e2e-owner/${PREFIX}-lab` }).first()
  await card.getByRole("button", { name: "Ignorer" }).click()
  await card.getByRole("menuitem", { name: "Exercice ou test" }).click()
  await expect(page.getByText(/ne réapparaîtra pas comme nouveau/).first()).toBeVisible()
  const state = await sql(`SELECT "state" FROM "ProjectDiscovery" WHERE "id" = $1`, [`${PREFIX}-disc-lab`])
  expect(state.rows[0].state).toBe("ignored")

  await page.getByRole("tab", { name: /Ignorés/ }).click()
  const ignored = page.locator("li", { hasText: `e2e-owner/${PREFIX}-lab` }).first()
  await expect(ignored.getByText("Ignoré : Exercice ou test")).toBeVisible()
  await ignored.getByRole("button", { name: "Restaurer" }).click()
  await expect(page.getByText("Candidat restauré.").first()).toBeVisible()
})

test("parcours 7 — hero administrable avec repli", async ({ page, request }) => {
  await login(page)
  const { rows } = await sql(`SELECT "id","title" FROM "Project" WHERE "slug" LIKE '${PREFIX}%' LIMIT 1`)
  await page.goto("/admin/projets?vue=avant")
  await page.getByLabel("Projet principal", { exact: true }).selectOption(rows[0].id)
  await page.getByRole("button", { name: "Enregistrer le hero" }).click()
  await expect(page.getByText(/Hero mis à jour/).first()).toBeVisible()
  const home = await (await request.get("/")).text()
  const caption = home.match(/<figcaption class="sr-only">([\s\S]*?)<\/figcaption>/)?.[1] ?? ""
  expect(caption.replace(/<!-- -->/g, "")).toContain(rows[0].title)

  // Archived: the hero falls back to the featured projects.
  await sql(`UPDATE "Project" SET "status" = 'archived' WHERE "id" = $1`, [rows[0].id])
  const after = await (await request.get("/")).text()
  expect((after.match(/<figcaption class="sr-only">([\s\S]*?)<\/figcaption>/)?.[1] ?? "").replace(/<!-- -->/g, "")).not.toContain(rows[0].title)
})

test("parcours 4 — plusieurs dépôts regroupés en une seule fiche", async ({ page, request }) => {
  await login(page)
  await page.goto("/admin/projets?vue=detectes")
  await expect(page.getByText(/semblent former une même application/)).toBeVisible()
  await page.getByRole("button", { name: "Sélectionner pour regrouper" }).first().click()
  await page.getByRole("button", { name: "Regrouper en une seule fiche" }).click()
  await page.waitForURL(/\/admin\/projets\/[a-z0-9]+/)
  const id = page.url().split("/").pop()!.split("?")[0]

  const links = await sql(`SELECT r."name", l."role", l."isPrimary" FROM "ProjectRepository" l JOIN "GitHubRepository" r ON r."id" = l."repositoryId" WHERE l."projectId" = $1 ORDER BY r."name"`, [id])
  expect(links.rows.map((r) => r.name)).toEqual([`${PREFIX}-shop-backend`, `${PREFIX}-shop-frontend`])
  expect(links.rows.map((r) => r.role)).toEqual(["backend", "frontend"])
  expect(links.rows.filter((r) => r.isPrimary)).toHaveLength(1)
  const project = (await sql(`SELECT "slug","technologies","status" FROM "Project" WHERE "id" = $1`, [id])).rows[0]
  expect(project.technologies).toEqual(expect.arrayContaining(["Next.js", "Tailwind CSS", "NestJS", "PostgreSQL"]))
  expect(project.status).toBe("draft")

  await page.getByRole("button", { name: "Publier", exact: true }).click()
  await expect(page.getByText("Réalisation publiée.").first()).toBeVisible({ timeout: 15_000 })
  expect((await request.get(`/work/${project.slug}`)).status()).toBe(200)
  const count = (await sql(`SELECT count(*)::int AS n FROM "Project" WHERE "slug" LIKE '${PREFIX}-shop%'`)).rows[0].n
  expect(count, "one page for two repositories").toBe(1)
})

test("parcours 2 — collaboration sur un dépôt tiers : rôle exigé, présentation honnête", async ({ page, request }) => {
  await login(page)
  await page.goto("/admin/projets?vue=detectes")
  const card = page.locator("li", { hasText: `someone-else/${PREFIX}-oss` }).first()
  await expect(card.getByText("Contribution intégrée")).toBeVisible()
  await card.getByRole("button", { name: "Créer la fiche" }).click()
  await page.waitForURL(/\/admin\/projets\/[a-z0-9]+/)
  await expect(page.locator('select[name="participation"]')).toHaveValue("contribution")
  const slug = await page.locator('input[name="slug"]').inputValue()

  await page.getByRole("button", { name: "Publier", exact: true }).click()
  await expect(page.getByRole("alert").filter({ hasText: "décrivez votre rôle personnel" })).toBeVisible({ timeout: 15_000 })
  expect((await request.get(`/work/${slug}`)).status()).toBe(404)

  await page.locator('textarea[name="cs_role"]').fill("Correction du rendu des tableaux et ajout de tests")
  await page.getByRole("button", { name: "Publier", exact: true }).click()
  await expect(page.getByText("Réalisation publiée.").first()).toBeVisible({ timeout: 15_000 })
  const html = await (await request.get(`/work/${slug}`)).text()
  expect(html).toContain("Contribution à un projet existant")
  expect(html).toContain("Correction du rendu des tableaux")
  expect(html, "contribution statistics stay in the admin").not.toMatch(/pull request/i)
  expect((await request.get(`/en/work/${slug}`)).status()).toBe(200)
})

test("sauvegarde JSON — associations et exclusions restaurées, aucun secret exporté", async ({ page }) => {
  await login(page)
  const before = await sql(`SELECT p."id", count(r."id")::int AS links FROM "Project" p LEFT JOIN "ProjectRepository" r ON r."projectId" = p."id" WHERE p."slug" LIKE '${PREFIX}%' GROUP BY p."id"`)
  const total = (await sql(`SELECT count(*)::int AS n FROM "Project"`)).rows[0].n
  // The import re-applies the publication check (audit S10): seed projects published without a
  // disclosure confirmation come back as drafts. Their statuses are restored afterwards so the
  // public specs that run later still find them.
  const statuses = (await sql(`SELECT "slug", "status"::text AS status FROM "Project"`)).rows as { slug: string; status: string }[]
  try {
    await page.goto("/admin/parametres")
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Télécharger l.export/ }).click()])
    const text = await (await import("node:fs/promises")).readFile((await download.path())!, "utf8")
    const data = JSON.parse(text)
    expect(data.format).toBe(2)
    expect(data.github.repositoryLinks.some((link: { repository: { fullName: string } }) => link.repository.fullName === `e2e-owner/${PREFIX}-crm`)).toBe(true)
    for (const secret of ["accessTokenEnc", "refreshTokenEnc", "github_pat_", "GitHubAccount"]) expect(text).not.toContain(secret)

    await page.locator('input[type="file"][name="file"]').setInputFiles({ name: "export.json", mimeType: "application/json", buffer: Buffer.from(text) })
    // Import in two steps (audit S10): check the file and read the before/after plan, then import.
    await page.getByRole("button", { name: "Vérifier le fichier" }).click()
    await expect(page.getByText("Fichier valide. Contenu qui sera remplacé :")).toBeVisible({ timeout: 30_000 })
    await page.getByRole("button", { name: "Importer" }).click()
    await page.getByRole("button", { name: "Remplacer le contenu" }).click()
    await expect(page.getByText(/Import terminé/).first()).toBeVisible({ timeout: 30_000 })

    const after = await sql(`SELECT p."id", count(r."id")::int AS links FROM "Project" p LEFT JOIN "ProjectRepository" r ON r."projectId" = p."id" WHERE p."slug" LIKE '${PREFIX}%' GROUP BY p."id"`)
    expect(after.rows).toEqual(before.rows)
    expect((await sql(`SELECT count(*)::int AS n FROM "Project"`)).rows[0].n).toBe(total)
  } finally {
    for (const { slug, status } of statuses) await sql(`UPDATE "Project" SET "status" = $1::"ProjectStatus" WHERE "slug" = $2`, [status, slug])
  }
})

test("nettoyage — un fichier inutilisé est supprimé, un fichier utilisé est conservé", async ({ page }) => {
  const fs = await import("node:fs/promises")
  const path = await import("node:path")
  const dir = path.join(process.cwd(), "public", "uploads")
  await fs.mkdir(dir, { recursive: true })
  const orphan = path.join(dir, `${PREFIX}-orphan.png`)
  const used = path.join(dir, `${PREFIX}-used.png`)
  const old = new Date(Date.now() - 3 * 24 * 3600_000)
  for (const file of [orphan, used]) {
    await fs.writeFile(file, png())
    await fs.utimes(file, old, old)
  }
  await sql(`INSERT INTO "Media" ("id","url","alt","type","size","createdAt") VALUES ('${PREFIX}-media','/uploads/${PREFIX}-used.png','Image utilisée','image/png',70,now())`)
  try {
    await login(page)
    await page.goto("/admin/medias")
    await page.getByRole("button", { name: "Rechercher" }).click()
    await expect(page.getByText(`${PREFIX}-orphan.png`)).toBeVisible()
    await expect(page.getByText(`${PREFIX}-used.png`)).toHaveCount(0)
    await page.getByRole("button", { name: "Supprimer ces fichiers" }).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Supprimer", exact: true }).click()
    await expect(page.getByText(/fichiers? supprimés?/).first()).toBeVisible()
    await expect(fs.access(orphan)).rejects.toThrow()
    await fs.access(used)
  } finally {
    await sql(`DELETE FROM "Media" WHERE "id" = '${PREFIX}-media'`)
    await fs.rm(used, { force: true })
    await fs.rm(orphan, { force: true })
  }
})

test("accessibilité (axe) — centre de découverte et intégration GitHub", async ({ page }) => {
  await login(page)
  for (const path of ["/admin/projets?vue=detectes", "/admin/parametres", "/admin/projets", "/admin/medias"]) {
    await page.goto(path)
    await page.waitForLoadState("networkidle")
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()
    expect(results.violations.map((v) => `${path}: ${v.id} (${v.nodes.length})`)).toEqual([])
  }
})
