"use client"

import { useActionState, useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import toast from "react-hot-toast"
import { AlertTriangle, Eye, History, RotateCcw, Save, Send, ShieldCheck, Sparkles, Trash2 } from "lucide-react"
import {
  Button,
  FormSection,
  Select,
  StatusBadge,
  TextArea,
  TextInput,
  Toggle,
  buttonClass,
  cx,
} from "../../_ui/primitives"
import TagInput from "../../_ui/TagInput"
import { discardPendingRevisionAction, restorePreviousRevisionAction, saveProjectAction } from "../../../../lib/actions/projects"
import { clearReviewReasonAction, fillProjectWithAIAction } from "../../../../lib/actions/github"
import { PROJECT_CONTEXTS, PROJECT_PARTICIPATIONS } from "../../../../lib/project-editorial"
import { useAction, useConfirm } from "../../_ui/overlays"
import { PROJECT_CATEGORIES, PROJECT_VISIBILITIES, slugify } from "../../../../lib/validation/project"
import { CASE_STUDY_FIELDS, CASE_STUDY_SPEC, PROJECT_EN_SPEC, formatField, translationPairs } from "../../../../lib/admin/form-fields"
import AutoTranslate from "../../_ui/AutoTranslate"
import { markBusy } from "../../_pwa/store"
import SuccessCheck from "../../../_components/motion/feedback/SuccessCheck"

const TRANSLATED = [...translationPairs(PROJECT_EN_SPEC), ...translationPairs(CASE_STUDY_SPEC, "cs_", "en_cs_")]

const AUTOSAVE_DELAY = 4000

const SECTIONS = [
  { id: "general", label: "Général" },
  { id: "participation", label: "Ma participation" },
  { id: "story", label: "Contexte & problème" },
  { id: "solution", label: "Solution" },
  { id: "role", label: "Mon rôle" },
  { id: "architecture", label: "Architecture" },
  { id: "outcome", label: "Résultat" },
  { id: "technologies", label: "Technologies" },
  { id: "media", label: "Captures" },
  { id: "repositories", label: "Dépôts & liens" },
  { id: "visibility", label: "Confidentialité & visibilité" },
  { id: "seo", label: "SEO & appel à l'action" },
  { id: "english", label: "Version anglaise" },
]

const GROUP_TITLES = {
  story: { title: "Contexte & problème", description: "Le point de départ : pour qui, pourquoi, avec quelles contraintes." },
  solution: { title: "Solution", description: "Ce que la solution apporte, en langage compréhensible par un non-développeur." },
  role: { title: "Mon rôle", description: "Ce que vous avez fait personnellement, et avec qui." },
  architecture: { title: "Architecture", description: "Vue simplifiée et non sensible de l'organisation technique." },
  outcome: { title: "Résultat & décisions", description: "Les sections vides ne s'affichent pas sur le site." },
}

function CaseStudyGroup({ group, values, prefix = "cs_" }) {
  return CASE_STUDY_FIELDS.filter((field) => field.group === group).map((field) => {
    const name = `${prefix}${field.key}`
    const defaultValue = formatField(field.kind, values?.[field.key])
    return field.rows === 1 ? (
      <TextInput key={name} name={name} label={field.label} description={field.description} defaultValue={defaultValue} optional />
    ) : (
      <TextArea
        key={name}
        name={name}
        label={field.label}
        description={field.description}
        defaultValue={defaultValue}
        rows={field.rows}
        optional
        className={field.mono ? "font-mono text-sm" : undefined}
      />
    )
  })
}

function CharCount({ value, max }) {
  const over = value.length > max
  return (
    <span className={cx("text-xs", over ? "text-red-600" : "text-navy/45")}>
      {value.length} / {max}
    </span>
  )
}

const monthValue = (value) => (value ? String(value).slice(0, 7) : "")

function IssuesPanel({ issues }) {
  if (!issues?.length) return null
  return (
    <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
      <p className="flex items-center gap-2 font-semibold">
        <AlertTriangle size={16} aria-hidden="true" />
        Avant de publier
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        {issues.map((issue) => (
          <li key={issue.key}>{issue.text}</li>
        ))}
      </ul>
    </div>
  )
}

export default function ProjectEditor({ project, suggestions, media, repositories, created, live = null, check = null }) {
  const router = useRouter()
  const isNew = !project
  const action = saveProjectAction.bind(null, project?.id ?? null)
  const [state, formAction, isPending] = useActionState(action, null)
  const { run, pending, pendingKey } = useAction()
  const { ask, dialog } = useConfirm()
  // Dirty = edited after the last successful save (derived, no effect needed).
  const [editedAt, setEditedAt] = useState(0)
  // Revisions only grow: the latest known one wins (explicit save or autosave).
  const [autosavedRevision, setAutosavedRevision] = useState(0)
  const projectId = project?.id
  const [autosave, setAutosave] = useState({ at: 0, status: "idle", message: "" })
  const autosaveTimer = useRef(null)
  const autosaveOff = useRef(false)
  const [needsDisclosure, setNeedsDisclosure] = useState(
    project ? project.visibility === "private" || (project.contexts ?? []).includes("professional") || Boolean(project.organization) : true
  )
  const [intent, setIntent] = useState(null)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [slug, setSlug] = useState(project?.slug ?? "")
  const [seoTitle, setSeoTitle] = useState(project?.seoTitle ?? "")
  const [seoDescription, setSeoDescription] = useState(project?.seoDescription ?? "")
  const [activeSection, setActiveSection] = useState("general")
  const formRef = useRef(null)
  const errors = state?.fieldErrors ?? {}
  const cs = project?.caseStudy ?? {}
  const en = project?.en ?? {}
  const status = state?.status ?? project?.status ?? "draft"
  const revision = Math.max(project?.revision ?? 0, state?.revision ?? 0, autosavedRevision)
  const savedAt = Math.max(state?.success ? state.at : 0, autosave.status === "saved" ? autosave.at : 0)
  const dirty = editedAt > savedAt
  const hasPending = Boolean(live?.pendingRevisionAt) || Boolean(state?.pending) || (status === "published" && autosave.status === "saved")
  const issues = state?.issues ?? null

  // Autosave: a few seconds after the last change, silently, never publishes.
  const runAutosave = useCallback(async () => {
    if (isNew || autosaveOff.current || !formRef.current) return
    const data = new FormData(formRef.current)
    data.set("intent", "autosave")
    setAutosave((current) => ({ ...current, status: "saving" }))
    try {
      const result = await saveProjectAction(projectId, null, data)
      if (result?.conflict) {
        autosaveOff.current = true
        setAutosave({ at: Date.now(), status: "conflict", message: result.error })
        toast.error(result.error, { duration: 10000 })
        return
      }
      if (result?.error) {
        setAutosave({ at: Date.now(), status: "paused", message: "Enregistrement automatique en pause : des champs sont à corriger." })
        return
      }
      if (typeof result?.revision === "number") setAutosavedRevision(result.revision)
      setAutosave({ at: Date.now(), status: "saved", message: "" })
    } catch {
      setAutosave({ at: Date.now(), status: "error", message: "Enregistrement automatique impossible (connexion). Vos saisies restent dans la page." })
    }
  }, [isNew, projectId])

  const markDirty = () => {
    setEditedAt(Date.now())
    if (isNew || autosaveOff.current) return
    clearTimeout(autosaveTimer.current)
    autosaveTimer.current = setTimeout(runAutosave, AUTOSAVE_DELAY)
  }
  useEffect(() => () => clearTimeout(autosaveTimer.current), [])

  // Feedback after each save.
  useEffect(() => {
    if (!state?.at) return
    clearTimeout(autosaveTimer.current)
    if (state.issues) {
      toast.error("Publication impossible : voir les points à corriger en haut du formulaire.")
      formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" })
      return
    }
    if (state.error) {
      toast.error(state.error)
      const firstInvalid = formRef.current?.querySelector('[aria-invalid="true"]')
      firstInvalid?.focus()
      firstInvalid?.scrollIntoView({ block: "center", behavior: "smooth" })
      return
    }
    if (state.intent === "preview") {
      // Private preview inside the admin (PWA scope); the public URL stays one tap away.
      router.push(projectId ? `/admin/projets/${projectId}/apercu` : state.previewUrl)
      return
    }
    // Publication: drawn check of the Motion Kit (instant with reduced motion).
    if (state.intent === "publish") toast.success(state.message, { icon: <SuccessCheck size={22} className="shrink-0 text-emerald-600" />, duration: 5000 })
    else toast.success(state.message)
    router.refresh()
  }, [state, router, projectId])

  // Unsaved changes: the PWA update reload waits (app/admin/_pwa/PwaRuntime.jsx).
  useEffect(() => {
    markBusy("project-editor", dirty)
    return () => markBusy("project-editor", false)
  }, [dirty])

  // Messages after the redirect that follows a creation.
  useEffect(() => {
    if (!created || !project) return
    if (created === "preview") {
      router.replace(`/admin/projets/${project.id}/apercu`)
      return
    }
    const messages = {
      "github-ai": "Fiche rédigée par l'IA depuis GitHub. Relisez-la, ajoutez vos captures, puis publiez.",
      "github-partial": "Fiche préparée depuis GitHub. La rédaction IA est incomplète : utilisez « Compléter avec l'IA » ou complétez à la main.",
      github: "Fiche préparée depuis GitHub. Ajoutez vos captures, vérifiez les informations, puis publiez.",
    }
    toast.success(messages[created] ?? "Réalisation créée. Vous pouvez maintenant ajouter des captures.", { duration: 8000 })
    router.replace(`/admin/projets/${project.id}`, { scroll: false })
  }, [created, project, router])

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [dirty])

  // Highlight the section in view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActiveSection(visible[0].target.id)
      },
      { rootMargin: "-20% 0px -70% 0px" }
    )
    SECTIONS.forEach((section) => {
      const element = document.getElementById(section.id)
      if (element) observer.observe(element)
    })
    return () => observer.disconnect()
  }, [])

  // The clicked button sends its own name="intent" value with the form data.
  const submitWith = (value) => () => setIntent(value)

  return (
    <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
      {/* Mobile: sections reachable from a sticky, scrollable strip (long form). */}
      <nav aria-label="Sections du formulaire" className="sticky top-[calc(var(--admin-topbar-h)+var(--safe-top))] z-20 -mx-4 mb-3 overflow-x-auto bg-[#f5f6f8]/95 px-4 py-2 backdrop-blur [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:hidden">
        <ul className="flex gap-1.5">
          {SECTIONS.map((section) => (
            <li key={section.id} className="shrink-0">
              <a
                href={`#${section.id}`}
                aria-current={activeSection === section.id ? "true" : undefined}
                className={cx(
                  "admin-press inline-flex h-9 items-center whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium",
                  activeSection === section.id ? "bg-navy text-white" : "bg-white text-navy/70 ring-1 ring-inset ring-gray-200"
                )}
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Sections du formulaire (bureau)" className="hidden lg:block">
        <ul className="sticky top-8 space-y-0.5 text-sm">
          {SECTIONS.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                aria-current={activeSection === section.id ? "true" : undefined}
                className={cx(
                  "block rounded-md px-3 py-1.5 transition-colors",
                  activeSection === section.id ? "bg-white font-medium text-navy shadow-sm" : "text-navy/60 hover:text-navy"
                )}
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <form
        ref={formRef}
        action={formAction}
        onChange={markDirty}
        noValidate
        className="min-w-0 space-y-5 pb-28"
      >
        {!isNew && <input type="hidden" name="revision" value={revision} />}
        <IssuesPanel issues={issues} />
        {live?.reviewReason && (
          <div role="status" className="flex flex-wrap items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
            <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            <p className="min-w-0 flex-1">{live.reviewReason}</p>
            <Button variant="secondary" size="sm" onClick={() => run(() => clearReviewReasonAction(project.id), { success: "Fiche marquée comme vérifiée." })}>
              <ShieldCheck size={15} aria-hidden="true" />
              J&apos;ai vérifié
            </Button>
          </div>
        )}
        {live?.aiFill && status !== "published" && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 px-5 py-3 text-sm text-violet-950">
            <Sparkles size={16} aria-hidden="true" className="shrink-0" />
            <p className="min-w-0 flex-1">
              L&apos;IA peut rédiger les champs vides à partir du dépôt GitHub (README, code, site en ligne). Ce que vous avez déjà écrit n&apos;est jamais remplacé.
            </p>
            <Button
              variant="secondary"
              size="sm"
              disabled={pending}
              onClick={() =>
                ask({
                  title: "Compléter la fiche avec l'IA ?",
                  description: dirty
                    ? "Les modifications non enregistrées seront perdues : enregistrez le brouillon d'abord si besoin. Seuls les champs vides seront remplis."
                    : "Seuls les champs vides seront remplis. Relisez le résultat avant de publier : l'IA peut se tromper.",
                  confirmLabel: "Compléter",
                  onConfirm: () =>
                    run(() => fillProjectWithAIAction(project.id), {
                      key: "ai-fill",
                      refresh: false,
                      onDone: (result) => {
                        toast.success(result?.message ?? "Fiche complétée.", { duration: 7000 })
                        if (result?.warning) toast(result.warning, { duration: 9000 })
                        if (result?.filled) window.location.reload()
                      },
                    }),
                })
              }
            >
              <Sparkles size={15} aria-hidden="true" />
              {pending && pendingKey === "ai-fill" ? "Rédaction en cours…" : "Compléter avec l'IA"}
            </Button>
          </div>
        )}
        {status === "published" && (hasPending || live?.hasPrevious) && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm text-blue-900">
            <History size={16} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              {hasPending
                ? "Modifications en attente : la version en ligne reste inchangée jusqu'à « Publier les modifications »."
                : "Une version précédente est disponible."}
            </span>
            {hasPending && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  ask({
                    title: "Abandonner les modifications en attente ?",
                    description: "Le formulaire reviendra à la version en ligne. Les captures ne sont pas concernées.",
                    confirmLabel: "Abandonner",
                    onConfirm: () => run(() => discardPendingRevisionAction(project.id), { success: "Modifications abandonnées.", onDone: () => window.location.reload(), refresh: false }),
                  })
                }
              >
                <Trash2 size={15} aria-hidden="true" />
                Abandonner
              </Button>
            )}
            {live?.hasPrevious && !hasPending && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  ask({
                    title: "Restaurer la version précédente ?",
                    description: "La version publiée avant la dernière publication remplace la version en ligne. Vous pourrez revenir en arrière de la même façon.",
                    confirmLabel: "Restaurer",
                    onConfirm: () => run(() => restorePreviousRevisionAction(project.id), { success: "Version précédente restaurée.", onDone: () => window.location.reload(), refresh: false }),
                  })
                }
              >
                <RotateCcw size={15} aria-hidden="true" />
                Restaurer la version précédente
              </Button>
            )}
          </div>
        )}
        {check && !check.ok && !issues && status !== "published" && (
          <details className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm">
            <summary className="cursor-pointer font-medium text-navy">
              {check.issues.length} point{check.issues.length > 1 ? "s" : ""} à compléter avant publication
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-navy/70">
              {check.issues.map((issue) => (
                <li key={issue.key}>{issue.text}</li>
              ))}
            </ul>
          </details>
        )}
        <FormSection id="general" title="Général" description="Ce que les visiteurs voient en premier sur la carte du projet.">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput
              name="title"
              label="Nom du projet"
              description="Ex. RH VEDEM."
              required
              defaultValue={project?.title ?? ""}
              error={errors.title}
              onChange={(event) => {
                if (!slugTouched) setSlug(slugify(event.target.value))
              }}
            />
            <TextInput
              name="slug"
              label="Slug (adresse de la page)"
              description={`/work/${slug || "…"}`}
              required
              value={slug}
              error={errors.slug}
              onChange={(event) => {
                setSlugTouched(true)
                setSlug(event.target.value)
              }}
            />
          </div>
          <TextArea
            name="summary"
            label="Description courte"
            description="Une à deux phrases orientées problème et solution, sans jargon technique."
            required
            rows={3}
            defaultValue={project?.summary ?? ""}
            error={errors.summary}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Select name="category" label="Type" options={PROJECT_CATEGORIES} defaultValue={project?.category ?? "business"} error={errors.category} />
            <Select
              name="visibility"
              label="Confidentialité"
              options={PROJECT_VISIBILITIES}
              defaultValue={project?.visibility ?? "private"}
              error={errors.visibility}
              onChange={(event) => setNeedsDisclosure((value) => value || event.target.value === "private")}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput
              name="publicUrl"
              type="url"
              inputMode="url"
              label="Site en ligne"
              description="Uniquement pour un projet public."
              optional
              placeholder="https://"
              defaultValue={project?.publicUrl ?? ""}
              error={errors.publicUrl}
            />
            <TextInput
              name="githubUrl"
              type="url"
              inputMode="url"
              label="Dépôt GitHub"
              description="Uniquement s'il est public : pas de lien vers un dépôt privé."
              optional
              placeholder="https://github.com/…"
              defaultValue={project?.githubUrl ?? ""}
              error={errors.githubUrl}
            />
          </div>
        </FormSection>

        <FormSection id="participation" title="Ma participation" description="Présentez honnêtement votre rôle : le travail de l'équipe et le vôtre sont distingués sur le site.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              name="participation"
              label="Type de participation"
              options={PROJECT_PARTICIPATIONS}
              defaultValue={project?.participation ?? ""}
            />
            <div className="grid grid-cols-2 gap-3">
              <TextInput name="periodStart" type="month" label="Début" optional defaultValue={monthValue(project?.periodStart)} />
              <TextInput name="periodEnd" type="month" label="Fin" optional description="Vide = en cours" defaultValue={monthValue(project?.periodEnd)} />
            </div>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-navy">Contexte</legend>
            <p className="-mt-1 mb-2 text-xs text-navy/55">Indépendant de la catégorie technique. Plusieurs choix possibles.</p>
            <div className="flex flex-wrap gap-2">
              {PROJECT_CONTEXTS.map((context) => (
                <label key={context.value} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-navy has-[:checked]:border-accent has-[:checked]:bg-accent/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/30">
                  <input
                    type="checkbox"
                    name="contexts"
                    value={context.value}
                    defaultChecked={(project?.contexts ?? []).includes(context.value)}
                    onChange={(event) => {
                      if (context.value === "professional") setNeedsDisclosure((value) => value || event.target.checked)
                    }}
                    className="h-4 w-4 accent-accent"
                  />
                  {context.label}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="text-xs text-navy/55">
            Votre rôle détaillé se renseigne dans « Mon rôle ». Il est obligatoire pour publier un projet réalisé en équipe ou une contribution.
          </p>
        </FormSection>

        {["story", "solution", "role", "architecture", "outcome"].map((group) => (
          <FormSection key={group} id={group} title={GROUP_TITLES[group].title} description={GROUP_TITLES[group].description}>
            <CaseStudyGroup group={group} values={cs} />
          </FormSection>
        ))}

        <FormSection
          id="technologies"
          title="Technologies"
          description="Affichées après le problème et la solution. Les suggestions viennent de la page Technologies."
        >
          <TagInput
            name="technologies"
            label="Technologies utilisées"
            description="Entrée ou virgule pour ajouter. N'indiquez que des technologies réellement utilisées."
            required
            defaultValue={project?.technologies ?? []}
            suggestions={suggestions}
            error={errors.technologies}
            onChange={markDirty}
            placeholder="Next.js, NestJS…"
          />
        </FormSection>

        <section id="media" className="scroll-mt-24">
          {media ?? (
            <FormSection id="media-placeholder" title="Captures" description="Captures d'écran anonymisées du projet.">
              <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center text-sm text-navy/60">
                Enregistrez d&apos;abord le brouillon pour pouvoir ajouter des captures.
              </p>
            </FormSection>
          )}
        </section>

        <section id="repositories" className="scroll-mt-24">
          {repositories}
        </section>

        <FormSection id="visibility" title="Confidentialité & visibilité" description="Le statut se change avec les boutons en bas de page. Par défaut, rien de confidentiel n'est affiché.">
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-gray-50 px-4 py-3 text-sm text-navy/70">
            Statut actuel : <StatusBadge status={status} />
            {status === "archived" && <span>Retirée du site, conservée ici.</span>}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput
              name="organization"
              label="Organisation"
              optional
              description="Entreprise, association ou école à l'origine du projet."
              defaultValue={project?.organization ?? ""}
              onChange={(event) => setNeedsDisclosure((value) => value || Boolean(event.target.value.trim()))}
            />
            <div className="pt-6">
              <Toggle name="showOrganization" label="Afficher le nom de l'organisation" description="Désactivé par défaut." defaultChecked={project?.showOrganization ?? false} />
            </div>
          </div>
          <Toggle
            name="showScreenshots"
            label="Afficher les captures sur le site"
            description="Désactivez pour un projet confidentiel : les captures restent ici, une illustration abstraite est affichée."
            defaultChecked={project?.showScreenshots ?? true}
          />
          {needsDisclosure && (
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3 text-sm text-navy">
              <input type="checkbox" name="disclosureConfirmed" defaultChecked={Boolean(project?.disclosureConfirmedAt)} className="mt-0.5 h-4 w-4 shrink-0 accent-accent" />
              <span>
                <span className="font-medium">Je confirme pouvoir présenter ce projet</span>
                <span className="mt-0.5 block text-xs text-navy/65">
                  Autorisation obtenue ; aucune donnée client, information personnelle, lien interne ou détail technique sensible dans le texte, les captures et les liens.
                  Mes permissions GitHub ne valent pas autorisation de diffusion.
                </span>
              </span>
            </label>
          )}
          <Toggle
            name="featured"
            label="Mettre en avant"
            description="Affichée dans « Réalisations » sur l'accueil et en tête de la page Réalisations."
            defaultChecked={project?.featured ?? false}
          />
          <TextInput
            name="order"
            type="number"
            min={0}
            inputMode="numeric"
            label="Position d'affichage"
            description="0 = en premier. Vous pouvez aussi utiliser les flèches dans la liste des réalisations."
            defaultValue={project?.order ?? ""}
            error={errors.order}
            fieldClassName="max-w-48"
          />
        </FormSection>

        <FormSection id="seo" title="SEO & appel à l'action" description="Facultatif : des valeurs par défaut sont utilisées si ces champs sont vides.">
          <TextInput
            name="seoTitle"
            label="Titre SEO"
            description="Par défaut : nom du projet — titre métier."
            optional
            value={seoTitle}
            onChange={(event) => setSeoTitle(event.target.value)}
            error={errors.seoTitle}
          />
          <div className="-mt-3 text-right">
            <CharCount value={seoTitle} max={70} />
          </div>
          <TextArea
            name="seoDescription"
            label="Description SEO"
            description="Par défaut : la description courte."
            optional
            rows={2}
            value={seoDescription}
            onChange={(event) => setSeoDescription(event.target.value)}
            error={errors.seoDescription}
          />
          <div className="-mt-3 text-right">
            <CharCount value={seoDescription} max={170} />
          </div>
          <p className="text-xs text-navy/55">
            L&apos;image de partage (Open Graph) est la carte générée du portfolio, identique pour toutes les pages.
          </p>
          <div className="border-t border-gray-100 pt-5">
            <CaseStudyGroup group="cta" values={cs} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextInput
              name="ctaLabel"
              label="Texte du bouton"
              description="Par défaut : « Discutons-en »."
              optional
              defaultValue={project?.ctaLabel ?? ""}
              error={errors.ctaLabel}
            />
            <TextInput
              name="ctaHref"
              label="Lien du bouton"
              description="Par défaut : le formulaire de contact avec ce projet cité."
              optional
              defaultValue={project?.ctaHref ?? ""}
              error={errors.ctaHref}
            />
          </div>
        </FormSection>

        <FormSection id="english" title="Version anglaise" description="Facultatif : chaque champ vide reprend le texte français sur /en.">
          <AutoTranslate pairs={TRANSLATED} />
          <details className="group" open={Boolean(project?.en)}>
            <summary className="cursor-pointer text-sm font-medium text-accent">
              {project?.en ? "Masquer / afficher les champs anglais" : "Ajouter une version anglaise"}
            </summary>
            <div className="mt-5 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextInput name="en_title" label="Name" optional defaultValue={en.title ?? ""} />
                <TextInput name="en_ctaLabel" label="Button label" optional defaultValue={en.ctaLabel ?? ""} />
              </div>
              <TextArea name="en_summary" label="Short description" optional rows={3} defaultValue={en.summary ?? ""} />
              <TextInput
                name="en_technologies"
                label="Technologies (comma separated)"
                description="Only if names differ in English (e.g. « Tâches planifiées » → « Scheduled jobs »)."
                optional
                defaultValue={formatField("csv", en.technologies)}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextInput name="en_seoTitle" label="SEO title" optional defaultValue={en.seoTitle ?? ""} />
                <TextInput name="en_seoDescription" label="SEO description" optional defaultValue={en.seoDescription ?? ""} />
              </div>
              {["story", "solution", "role", "architecture", "outcome", "cta"].map((group) => (
                <CaseStudyGroup key={group} group={group} values={en.caseStudy} prefix="en_cs_" />
              ))}
            </div>
          </details>
        </FormSection>

        <div className="admin-actionbar fixed inset-x-0 bottom-(--admin-bottom-space) z-30 border-t border-gray-200 bg-white/95 backdrop-blur transition-[left] duration-(--pm-duration-component) ease-(--pm-ease-expo) lg:left-(--admin-sidebar-w)">
          <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-3 sm:px-6 lg:px-10 [&>button]:flex-1 sm:[&>button]:flex-none">
            <div className="mr-auto hidden min-w-0 items-center gap-2 text-sm sm:flex">
              <StatusBadge status={status} />
              <span className={cx("hidden truncate sm:inline", dirty ? "text-amber-700" : "text-navy/50")} aria-live="polite">
                {autosave.status === "saving"
                  ? "Enregistrement…"
                  : autosave.status === "paused" || autosave.status === "conflict" || autosave.status === "error"
                    ? autosave.message
                    : dirty
                      ? "Modifications non enregistrées"
                      : isNew
                        ? "Nouvelle réalisation"
                        : status === "published" && hasPending
                          ? "Brouillon enregistré — non publié"
                          : "Tout est enregistré"}
              </span>
            </div>
            <span className="hidden sm:inline">
              <Link href="/admin/projets" className={buttonClass({ variant: "ghost" })}>
                Annuler
              </Link>
            </span>
            <Button
                type="submit"
                variant="secondary"
                name="intent"
                value={status === "published" ? "save" : "draft"}
                onClick={submitWith("draft")}
                pending={isPending && intent === "draft"}
                pendingLabel="Enregistrement…"
                disabled={isPending}
              >
                <Save size={16} aria-hidden="true" />
                <span className="hidden sm:inline">Enregistrer le brouillon</span>
                <span className="sm:hidden">Brouillon</span>
              </Button>
            <Button
              type="submit"
              variant="secondary"
              name="intent"
                value="preview"
                onClick={submitWith("preview")}
              pending={isPending && intent === "preview"}
              disabled={isPending}
              title="Enregistre puis affiche la page telle qu'elle apparaîtra"
            >
              <Eye size={16} aria-hidden="true" />
              Aperçu
            </Button>
            {status === "published" ? (
              <Button
                type="submit"
                variant="accent"
                name="intent"
                value="publish"
                onClick={submitWith("publish")}
                pending={isPending && intent === "publish"}
                pendingLabel="Publication…"
                disabled={isPending || !hasPending && !dirty}
                title="Remplace la version en ligne par vos modifications"
              >
                <Send size={16} aria-hidden="true" />
                <span className="hidden sm:inline">Publier les modifications</span>
                <span className="sm:hidden">Publier</span>
              </Button>
            ) : (
              <Button
                type="submit"
                variant="accent"
                name="intent"
                value="publish"
                onClick={submitWith("publish")}
                pending={isPending && intent === "publish"}
                pendingLabel="Publication…"
                disabled={isPending}
              >
                <Send size={16} aria-hidden="true" />
                Publier
              </Button>
            )}
          </div>
        </div>
      </form>
      {dialog}
    </div>
  )
}
