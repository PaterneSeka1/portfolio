import { requireAdmin } from "../../../../lib/auth/current-user"
import { PageHeader } from "../../_ui/primitives"
import { loadAppearanceAdmin } from "../../../../features/appearance/server/admin-view.js"
import AppearanceAdmin from "./AppearanceAdmin"

// Authenticated, never cached, never indexed (admin layout): the simulated date
// only changes this page, never the public site.
export const dynamic = "force-dynamic"
export const metadata = { title: "Apparence — PS Admin" }

export default async function AppearancePage({ searchParams }) {
  await requireAdmin()
  const data = await loadAppearanceAdmin(await searchParams)
  return (
    <>
      <PageHeader
        title="Apparence et événements"
        description="Thèmes événementiels programmés (Noël, Nouvel An, Pâques, événements personnalisés). L'identité du site, la navigation et les textes ne changent jamais."
      />
      <AppearanceAdmin {...data} />
    </>
  )
}
