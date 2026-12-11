import { requireAdmin } from "@/server/auth/current-user"
import { getGitHubOverview } from "@/features/github/server/db"
import { getPushDevices } from "@/features/notifications/server/subscriptions"
import { vapidConfig } from "@/features/notifications/server/send"
import { PageHeader } from "../../_ui/primitives"
import SettingsPanels from "./SettingsPanels"
import GitHubIntegration from "./GitHubIntegration"
import PushSettings from "./PushSettings"
import ApplicationPanel from "./ApplicationPanel"

export const dynamic = "force-dynamic"
export const metadata = { title: "Paramètres — PS Admin" }

export default async function AdminSettingsPage() {
  const session = await requireAdmin()
  const [overview, devices] = await Promise.all([getGitHubOverview(), getPushDevices()])
  // Only the public VAPID key reaches the client.
  const vapid = vapidConfig()
  return (
    <>
      <PageHeader title="Paramètres" description="Intégration GitHub, notifications, application, sauvegarde du contenu et compte." />
      <div className="mb-6">
        <GitHubIntegration overview={JSON.parse(JSON.stringify(overview))} />
      </div>
      <div className="mb-6 space-y-6">
        <PushSettings configured={Boolean(vapid)} publicKey={vapid?.publicKey ?? ""} devices={devices} />
        <ApplicationPanel />
      </div>
      <SettingsPanels email={session.email} remember={session.remember} />
    </>
  )
}
