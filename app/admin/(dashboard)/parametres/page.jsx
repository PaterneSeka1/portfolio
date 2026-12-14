import Link from "next/link"
import { ChevronRight, Palette, Sparkles } from "lucide-react"
import { requireAdmin } from "@/server/auth/current-user"
import { getGitHubOverview } from "@/features/github/server/db"
import { getPushDevices } from "@/features/notifications/server/subscriptions"
import { vapidConfig } from "@/features/notifications/server/send"
import { groqModel, groqTranslationModel, isGroqConfigured } from "@/features/ai/server/groq"
import { getAppearanceConfig } from "@/features/appearance/server/appearance"
import { MODES } from "@/features/appearance/domain/resolve"
import { Badge, Card, CardHeader, PageHeader } from "../../_ui/primitives"
import { AccountCard, BackupCard, SecurityCard } from "./SettingsPanels"
import GitHubIntegration from "./GitHubIntegration"
import PushSettings from "./PushSettings"
import ApplicationPanel from "./ApplicationPanel"

export const dynamic = "force-dynamic"
export const metadata = { title: "Paramètres — PS Admin" }

const SECTIONS = [
  { id: "compte", label: "Compte" },
  { id: "github", label: "GitHub" },
  { id: "ia", label: "IA" },
  { id: "notifications", label: "Notifications" },
  { id: "apparence", label: "Apparence" },
  { id: "application", label: "Application (PWA)" },
  { id: "securite", label: "Sécurité" },
  { id: "sauvegardes", label: "Sauvegardes" },
]

function SettingsNav() {
  return (
    <nav aria-label="Sections des paramètres" className="mb-6 lg:mb-0">
      {/* Phones: vertical list (no horizontal strip); desktop: sticky side list. */}
      <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:sticky lg:top-8 lg:grid-cols-1 lg:gap-0.5">
        {SECTIONS.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="admin-press flex min-h-11 items-center rounded-lg bg-white px-3 text-sm font-medium text-navy ring-1 ring-inset ring-gray-200 hover:bg-gray-50 lg:min-h-9 lg:bg-transparent lg:font-normal lg:text-navy/75 lg:ring-0 lg:hover:bg-white lg:hover:text-navy"
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function AiCard() {
  const configured = isGroqConfigured()
  return (
    <Card id="ia" className="scroll-mt-20" aria-labelledby="ai-title">
      <CardHeader id="ai-title" title="IA" description="Propositions de texte depuis GitHub et traduction anglaise. Rien n'est appliqué ni publié sans votre validation." />
      <dl className="grid gap-4 px-5 py-5 text-sm sm:grid-cols-3 sm:px-6">
        <div>
          <dt className="text-xs font-medium text-navy/70">Fournisseur</dt>
          <dd className="mt-1 flex items-center gap-2 text-navy">
            Groq
            <Badge tone={configured ? "success" : "warning"} dot>
              {configured ? "Configuré" : "Non configuré"}
            </Badge>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-medium text-navy/70">Modèle de rédaction</dt>
          <dd className="mt-1 break-all font-mono text-[13px] text-navy">{groqModel()}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-medium text-navy/70">Modèle de traduction</dt>
          <dd className="mt-1 break-all font-mono text-[13px] text-navy">{groqTranslationModel()}</dd>
        </div>
      </dl>
      {!configured && (
        <p className="flex items-start gap-2 border-t border-gray-100 px-5 py-4 text-sm text-navy/75 sm:px-6">
          <Sparkles size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
          Ajoutez GROQ_API_KEY aux variables du serveur pour activer « Rédiger avec l&apos;IA ».
        </p>
      )}
    </Card>
  )
}

async function AppearanceCard() {
  const { settings, events } = await getAppearanceConfig()
  const active = events.filter((event) => event.status === "active").length
  return (
    <Card id="apparence" className="scroll-mt-20" aria-labelledby="appearance-title">
      <CardHeader id="appearance-title" title="Apparence" />
      <Link href="/admin/apparence" className="admin-press flex min-h-16 items-center gap-3 px-5 py-4 hover:bg-gray-50 sm:px-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
          <Palette size={19} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-navy">Thèmes événementiels</span>
          <span className="block text-[13px] text-navy/70">
            {MODES[settings.mode] ?? settings.mode} · {active} événement{active > 1 ? "s" : ""} actif{active > 1 ? "s" : ""}
          </span>
        </span>
        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-navy/40" />
      </Link>
    </Card>
  )
}

export default async function AdminSettingsPage() {
  const session = await requireAdmin()
  const [overview, devices] = await Promise.all([getGitHubOverview(), getPushDevices()])
  // Only the public VAPID key reaches the client.
  const vapid = vapidConfig()
  return (
    <>
      <PageHeader title="Paramètres" />
      <div className="lg:grid lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-8">
        <SettingsNav />
        <div className="min-w-0 space-y-6">
          <AccountCard email={session.email} remember={session.remember} />
          <GitHubIntegration overview={JSON.parse(JSON.stringify(overview))} />
          <AiCard />
          <PushSettings configured={Boolean(vapid)} publicKey={vapid?.publicKey ?? ""} devices={devices} />
          <AppearanceCard />
          <ApplicationPanel />
          <SecurityCard />
          <BackupCard />
        </div>
      </div>
    </>
  )
}
