import { requireAdmin } from "@/server/auth/current-user"
import { PageHeader } from "../../_ui/primitives"
import { loadAppearanceAdmin } from "../../../../features/appearance/server/admin-view.js"
import AppearanceAdmin from "./AppearanceAdmin"
import { getDictionary } from "@/shared/i18n"
import { getLocalizedProfile } from "@/features/profile/server/db"
import { getProjects } from "@/features/projects/server/db"
import { pickShowcaseProjects } from "@/features/projects/domain/presentation"

/**
 * Real home data for the edition previews, in both languages: same profile,
 * same published projects and same selection rules as the public home.
 * Only the dictionary entries the edition components read are sent.
 */
async function loadPreviewHome(locale) {
  try {
    const [profile, projects] = await Promise.all([getLocalizedProfile(locale), getProjects(locale)])
    const dict = getDictionary(locale)
    const [spotlight, ...selected] = projects.filter((project) => project.featured)
    return {
      profile,
      spotlight: spotlight ?? null,
      more: selected.slice(0, 3),
      products: pickShowcaseProjects(projects).filter((project) => project.slug !== spotlight?.slug),
      dict: {
        hero: dict.hero,
        home: { featured: dict.home.featured, selectedWork: dict.home.selectedWork },
        edition: dict.edition,
        a11y: { newTab: dict.a11y.newTab },
        cursor: dict.cursor,
        work: {
          categories: dict.work.categories,
          privateBadge: dict.work.privateBadge,
          publicBadge: dict.work.publicBadge,
          internalBadge: dict.work.internalBadge,
          stackLabel: dict.work.stackLabel,
          highlightsLabel: dict.work.highlightsLabel,
        },
      },
    }
  } catch {
    return null
  }
}

// Authenticated, never cached, never indexed (admin layout): the simulated date
// only changes this page, never the public site.
export const dynamic = "force-dynamic"
export const metadata = { title: "Apparence — PS Admin" }

export default async function AppearancePage({ searchParams }) {
  await requireAdmin()
  const [data, fr, en] = await Promise.all([loadAppearanceAdmin(await searchParams), loadPreviewHome("fr"), loadPreviewHome("en")])
  return (
    <>
      <PageHeader
        title="Apparence et événements"
        description="Thèmes événementiels programmés (Noël, Nouvel An, Pâques, événements personnalisés). L'identité du site, la navigation et les textes ne changent jamais."
      />
      <AppearanceAdmin {...data} home={fr && en ? { fr, en } : null} />
    </>
  )
}
