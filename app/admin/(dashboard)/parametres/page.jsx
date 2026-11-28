import { requireAdmin } from "../../../../lib/auth/current-user"
import { getGitHubOverview } from "../../../../lib/db/github"
import { PageHeader } from "../../_ui/primitives"
import SettingsPanels from "./SettingsPanels"
import GitHubIntegration from "./GitHubIntegration"

export const dynamic = "force-dynamic"
export const metadata = { title: "Paramètres — Administration" }

export default async function AdminSettingsPage() {
  const session = await requireAdmin()
  const overview = await getGitHubOverview()
  return (
    <>
      <PageHeader title="Paramètres" description="Intégration GitHub, sauvegarde du contenu et informations du compte." />
      <div className="mb-6">
        <GitHubIntegration overview={JSON.parse(JSON.stringify(overview))} />
      </div>
      <SettingsPanels email={session.email} remember={session.remember} />
    </>
  )
}
