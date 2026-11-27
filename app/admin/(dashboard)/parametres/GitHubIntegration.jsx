"use client"

import { useActionState, useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import toast from "react-hot-toast"
import { AlertTriangle, CheckCircle2, ExternalLink, Github, KeyRound, ShieldCheck, Star, Unplug } from "lucide-react"
import { Badge, Button, ButtonLink, Card, CardHeader, TextInput, Toggle, buttonClass, cx } from "../../_ui/primitives"
import { useAction, useConfirm } from "../../_ui/overlays"
import GitHubSyncButton from "../../_ui/GitHubSyncButton"
import {
  cancelSyncAction,
  connectPersonalTokenAction,
  reencryptTokensAction,
  revokeGitHubAccountAction,
  setPrimaryGitHubAccountAction,
  updateSyncSettingsAction,
} from "../../../../lib/actions/github"
import { formatRelative } from "../../../../lib/format-admin"

const CALLBACK_MESSAGES = {
  connected: ["success", "Compte GitHub connecté. Lancez une synchronisation pour détecter vos projets."],
  denied: ["error", "Autorisation annulée sur GitHub."],
  invalid_state: ["error", "Connexion refusée : la demande a expiré ou ne vient pas de cette session. Réessayez."],
  invalid_code: ["error", "Réponse de GitHub invalide. Réessayez."],
  exchange_failed: ["error", "GitHub n'a pas validé la connexion. Vérifiez la configuration de la GitHub App."],
  not_configured: ["error", "La GitHub App n'est pas configurée (GITHUB_APP_CLIENT_ID / GITHUB_APP_CLIENT_SECRET)."],
  no_key: ["error", "GITHUB_TOKEN_ENCRYPTION_KEYS manque : les jetons ne peuvent pas être stockés."],
}

const STATUS = {
  active: { label: "Connecté", tone: "success" },
  expired: { label: "À reconnecter", tone: "warning" },
  revoked: { label: "Révoqué", tone: "neutral" },
  error: { label: "Erreur", tone: "danger" },
}

const RUN_STATUS = {
  running: { label: "En cours", tone: "info" },
  success: { label: "Réussie", tone: "success" },
  partial: { label: "Partielle", tone: "warning" },
  failed: { label: "Interrompue", tone: "danger" },
}

function PersonalTokenForm() {
  const [state, formAction, pending] = useActionState(connectPersonalTokenAction, null)
  const formRef = useRef(null)
  const router = useRouter()
  useEffect(() => {
    if (!state?.at) return
    if (state.error) toast.error(state.error)
    else {
      toast.success(state.message)
      formRef.current?.reset()
      router.refresh()
    }
  }, [state, router])
  return (
    <form ref={formRef} action={formAction} className="space-y-3" autoComplete="off">
      <TextInput
        name="token"
        type="password"
        label="Jeton d'accès personnel (fine-grained)"
        description="Permissions en lecture seule : Metadata et Contents. Le jeton est chiffré, jamais réaffiché ni envoyé au navigateur."
        placeholder="github_pat_…"
        spellCheck={false}
      />
      <Button type="submit" variant="secondary" size="sm" pending={pending} pendingLabel="Vérification…">
        <KeyRound size={15} aria-hidden="true" />
        Connecter avec ce jeton
      </Button>
    </form>
  )
}

function Counters({ counters }) {
  const items = [
    ["repositoriesSeen", "dépôts lus"],
    ["discoveriesNew", "nouveaux projets"],
    ["candidatesNew", "candidats à confirmer"],
    ["autoLinked", "associés automatiquement"],
    ["changes", "changements détectés"],
    ["enriched", "dépôts analysés"],
  ].filter(([key]) => counters?.[key])
  if (!items.length) return null
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-navy/70">
      {items.map(([key, label]) => (
        <li key={key}>
          <span className="font-semibold text-navy">{counters[key]}</span> {label}
        </li>
      ))}
    </ul>
  )
}

export default function GitHubIntegration({ overview }) {
  const { accounts, settings, run, config, discoveries } = overview
  const searchParams = useSearchParams()
  const router = useRouter()
  const { run: runAction, pending } = useAction()
  const { ask, dialog } = useConfirm()
  const callback = searchParams.get("github")

  useEffect(() => {
    const message = callback && CALLBACK_MESSAGES[callback]
    if (!message) return
    toast[message[0]](message[1], { duration: 7000 })
    const url = new URL(window.location.href)
    url.searchParams.delete("github")
    router.replace(`${url.pathname}${url.search}#github`, { scroll: false })
  }, [callback, router])

  const active = accounts.filter((account) => account.status === "active")
  const missing = [
    !config.encryption && "GITHUB_TOKEN_ENCRYPTION_KEYS (chiffrement des jetons)",
    !config.oauth && "GITHUB_APP_CLIENT_ID / GITHUB_APP_CLIENT_SECRET (connexion par GitHub App)",
    !config.cron && "CRON_SECRET (synchronisation quotidienne)",
    !config.webhook && "GITHUB_WEBHOOK_SECRET (webhooks, facultatif)",
  ].filter(Boolean)
  const pendingCount = (discoveries.new ?? 0) + (discoveries.candidate ?? 0)

  return (
    <Card id="github" className="scroll-mt-24" aria-labelledby="github-title">
      <CardHeader
        id="github-title"
        title="Intégration GitHub"
        description="GitHub devient la source de découverte de vos réalisations. Accès en lecture seule : rien n'est publié sans votre validation."
        actions={active.length > 0 && <GitHubSyncButton size="sm" />}
      />
      <div className="space-y-6 px-5 py-5 sm:px-6">
        {missing.length > 0 && (
          <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertTriangle size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">Configuration serveur incomplète</p>
              <ul className="mt-1 list-disc pl-5 text-amber-900/85">
                {missing.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="mt-1 text-amber-900/75">Voir docs/github/GITHUB_SETUP.md.</p>
            </div>
          </div>
        )}

        {/* Accounts */}
        <section aria-labelledby="github-accounts">
          <h3 id="github-accounts" className="mb-3 text-sm font-semibold text-navy">
            Comptes connectés
          </h3>
          {accounts.length === 0 ? (
            <p className="text-sm text-navy/70">Aucun compte connecté. La connexion GitHub est indépendante de votre connexion à l&apos;administration.</p>
          ) : (
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
              {accounts.map((account) => {
                const status = STATUS[account.status] ?? STATUS.error
                return (
                  <li key={account.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {account.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={account.avatarUrl} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full bg-gray-100" />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy/5 text-navy/65">
                          <Github size={18} aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-medium text-navy">
                          {account.login}
                          <Badge tone={status.tone} dot>
                            {status.label}
                          </Badge>
                          {account.isPrimary && <Badge tone="accent">Principal</Badge>}
                        </p>
                        <p className="text-xs text-navy/65">
                          {account.authType === "app_user" ? "GitHub App" : "Jeton personnel"}
                          {account.lastSyncAt ? ` · synchronisé ${formatRelative(account.lastSyncAt)}` : " · jamais synchronisé"}
                          {account.tokenExpiresAt && account.status === "active" ? ` · jeton renouvelé automatiquement` : ""}
                        </p>
                        {account.organizations?.length > 0 && (
                          <p className="mt-0.5 text-xs text-navy/65">
                            Organisations visibles : {account.organizations.map((org) => org.login).join(", ")}
                            <span className="text-navy/40"> — l&apos;appartenance n&apos;est pas une preuve de contribution</span>
                          </p>
                        )}
                        {account.lastError && <p className="mt-0.5 text-xs text-red-600">{account.lastError}</p>}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {account.status !== "active" && config.oauth && account.authType === "app_user" && (
                        // Full navigation on purpose: the route redirects to GitHub (no prefetch).
                        // eslint-disable-next-line @next/next/no-html-link-for-pages
                        <a href="/api/github/oauth/start" className={buttonClass({ variant: "secondary", size: "sm" })}>
                          Reconnecter
                        </a>
                      )}
                      {!account.isPrimary && account.status === "active" && (
                        <Button variant="ghost" size="sm" onClick={() => runAction(() => setPrimaryGitHubAccountAction(account.id), { success: "Compte principal mis à jour." })}>
                          <Star size={15} aria-hidden="true" />
                          Principal
                        </Button>
                      )}
                      {account.status !== "revoked" && (
                        <Button
                          variant="dangerGhost"
                          size="sm"
                          onClick={() =>
                            ask({
                              title: `Révoquer la connexion de ${account.login} ?`,
                              description: "Les jetons seront supprimés. Les dépôts déjà détectés et vos fiches sont conservés. Vous pourrez reconnecter le compte plus tard.",
                              confirmLabel: "Révoquer",
                              onConfirm: () => runAction(() => revokeGitHubAccountAction(account.id), { success: "Connexion révoquée." }),
                            })
                          }
                        >
                          <Unplug size={15} aria-hidden="true" />
                          Révoquer
                        </Button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {config.oauth ? (
              // eslint-disable-next-line @next/next/no-html-link-for-pages
              <a href="/api/github/oauth/start" className={buttonClass({ variant: accounts.length ? "secondary" : "primary", size: "sm" })}>
                <Github size={15} aria-hidden="true" />
                {accounts.length ? "Ajouter un autre compte" : "Connecter mon compte GitHub"}
              </a>
            ) : null}
            {config.installUrl && (
              <ButtonLink href={config.installUrl} external variant="ghost" size="sm">
                <ExternalLink size={15} aria-hidden="true" />
                Choisir les dépôts et organisations autorisés
              </ButtonLink>
            )}
          </div>
          <details className="mt-4 rounded-lg border border-gray-200 px-4 py-3">
            <summary className="cursor-pointer text-sm font-medium text-navy">Connexion par jeton personnel (alternative)</summary>
            <div className="mt-3">
              <PersonalTokenForm />
            </div>
          </details>
        </section>

        {/* Sync */}
        <section aria-labelledby="github-sync" className="border-t border-gray-100 pt-5">
          <h3 id="github-sync" className="mb-3 text-sm font-semibold text-navy">
            Synchronisation
          </h3>
          {run ? (
            <div className="space-y-2 rounded-lg bg-gray-50 px-4 py-3">
              <p className="flex flex-wrap items-center gap-2 text-sm text-navy/75">
                Dernière synchronisation
                <Badge tone={RUN_STATUS[run.status]?.tone ?? "neutral"} dot>
                  {RUN_STATUS[run.status]?.label ?? run.status}
                </Badge>
                <span>{formatRelative(run.finishedAt ?? run.startedAt)}</span>
                <span className="text-navy/45">({run.trigger === "cron" ? "planifiée" : run.trigger === "manual" ? "manuelle" : run.trigger})</span>
              </p>
              <Counters counters={run.counters} />
              {run.progress?.truncated && (
                <p className="text-xs text-navy/65">Certaines années comptent plus de 100 contributions par dépôt : les dates de première et dernière contribution sont approximatives.</p>
              )}
              {run.counters?.restrictedContributions > 0 && (
                <p className="text-xs text-navy/65">
                  {run.counters.restrictedContributions} contribution(s) privée(s) non détaillée(s) : GitHub ne fournit pas leurs dépôts sans accès. L&apos;historique n&apos;est donc pas exhaustif.
                </p>
              )}
              {run.errors?.length > 0 && (
                <details>
                  <summary className="cursor-pointer text-sm font-medium text-amber-800">
                    {run.errors.length} point{run.errors.length > 1 ? "s" : ""} à vérifier
                  </summary>
                  <ul className="mt-2 space-y-1 text-xs text-navy/70">
                    {run.errors.map((error, index) => (
                      <li key={index}>
                        <span className="font-medium">{error.scope}</span> — {error.message}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {run.status === "running" && (
                <Button variant="ghost" size="sm" onClick={() => runAction(() => cancelSyncAction(), { success: "Synchronisation arrêtée." })} disabled={pending}>
                  Arrêter la synchronisation en cours
                </Button>
              )}
            </div>
          ) : (
            <p className="text-sm text-navy/70">Aucune synchronisation pour l&apos;instant.</p>
          )}
          {pendingCount > 0 && (
            <p className="mt-3 flex items-center gap-2 text-sm text-navy/75">
              <CheckCircle2 size={16} aria-hidden="true" className="text-accent" />
              {pendingCount} projet{pendingCount > 1 ? "s" : ""} détecté{pendingCount > 1 ? "s" : ""} à examiner —{" "}
              <Link href="/admin/projets?vue=detectes" className="font-medium text-accent hover:text-navy">
                ouvrir le centre de découverte
              </Link>
            </p>
          )}
          <div className={cx("mt-4 space-y-2", pending && "opacity-70")}>
            <Toggle
              name="autoSync"
              label="Synchronisation quotidienne automatique"
              description="Détecte nouveaux dépôts, contributions et changements utiles. Elle ne publie jamais rien."
              checked={settings.autoSync}
              onChange={(event) => runAction(() => updateSyncSettingsAction({ autoSync: event.target.checked }), { success: "Préférence enregistrée." })}
            />
            <Toggle
              name="includeForks"
              label="Proposer aussi les forks sans contribution"
              description="Désactivé par défaut : un simple fork n'est pas une réalisation."
              checked={settings.includeForks}
              onChange={(event) => runAction(() => updateSyncSettingsAction({ includeForks: event.target.checked }), { success: "Préférence enregistrée." })}
            />
          </div>
        </section>

        <details className="border-t border-gray-100 pt-4 text-sm">
          <summary className="cursor-pointer font-medium text-navy/70">Sécurité avancée</summary>
          <div className="mt-3 space-y-2 text-navy/65">
            <p className="flex items-start gap-2">
              <ShieldCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-600" />
              Jetons chiffrés (AES-256-GCM), uniquement utilisés côté serveur. URL de rappel OAuth : <code className="break-all text-xs">{config.callbackUrl}</code>
            </p>
            <Button variant="secondary" size="sm" onClick={() => runAction(() => reencryptTokensAction(), { success: "Jetons rechiffrés avec la clé courante." })}>
              Rechiffrer les jetons (après rotation de clé)
            </Button>
          </div>
        </details>
      </div>
      {dialog}
    </Card>
  )
}
