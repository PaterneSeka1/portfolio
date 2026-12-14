"use client"

import { useActionState, useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import toast from "react-hot-toast"
import { AlertTriangle, Eye, History, RotateCcw, Save, Send, ShieldCheck, Trash2 } from "lucide-react"
import {
  Button,
  Callout,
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
import ListField from "../../_ui/ListField"
import { discardPendingRevisionAction, restorePreviousRevisionAction, saveProjectAction } from "@/features/projects/actions/projects"
import { clearReviewReasonAction } from "@/features/github/actions"
import AiProposalsPanel from "../../../../features/ai/components/AiProposalsPanel"
import { PROJECT_CONTEXTS, PROJECT_PARTICIPATIONS } from "@/features/projects/domain/editorial"
import { useAction, useConfirm } from "../../_ui/overlays"
import { PROJECT_CATEGORIES, PROJECT_VISIBILITIES, slugify } from "@/features/projects/domain/validation"
import { CASE_STUDY_FIELDS, CASE_STUDY_SPEC, PROJECT_EN_SPEC, formatField, translationPairs } from "@/shared/forms/form-fields"
import AutoTranslate from "../../_ui/AutoTranslate"
import { markBusy } from "../../_pwa/store"
import SuccessCheck from "@/shared/motion/feedback/SuccessCheck"
import { useLeaveGuard, useProjectSave } from "../../../../features/projects/components/useProjectSave"
import { countFields, sectionStatus } from "@/features/projects/domain/section-status"
import { DesktopSectionNav, MobileSectionPicker, SectionStepper } from "./EditorSectionNav"

const TRANSLATED = [...translationPairs(PROJECT_EN_SPEC), ...translationPairs(CASE_STUDY_SPEC, "cs_", "en_cs_")]

const AUTOSAVE_DELAY = 4000

// Order of the guided path: what the project is, who did what, the story, then proof and publication.
const SECTIONS = [
  { id: "general", label: "Général" },
  { id: "participation", label: "Participation" },
  { id: "role", label: "Mon rôle" },
  { id: "story", label: "Contexte & problème" },
  { id: "solution", label: "Solution & fonctionnalités" },
  { id: "architecture", label: "Architecture" },
  { id: "technologies", label: "Technologies" },
  { id: "outcome", label: "Résultats" },
  { id: "media", label: "Captures" },
  { id: "repositories", label: "Dépôts GitHub" },
  { id: "seo", label: "SEO & appel à l'action" },
  { id: "english", label: "Version anglaise" },
  { id: "visibility", label: "Confidentialité & publication" },
]

const DESKTOP = "(min-width: 1024px)"
const FIELD_SELECTOR =
  'input[name]:not([type="hidden"]):not([type="file"]):not([type="submit"]), textarea[name], select[name], input[type="hidden"][data-section-field]'

/** Reads the controls of one section of the form and returns its status (see section-status.js). */
function readSectionStatus(element) {
  if (!element) return null
  const controls = [...element.querySelectorAll(FIELD_SELECTOR)].map((control) => ({
    name: control.name,
    type: control.tagName === "SELECT" ? "select" : control.type,
    value: control.value,
    checked: control.checked,
    required: control.required || control.hasAttribute("data-required"),
    invalid: control.getAttribute("aria-invalid") === "true" || control.hasAttribute("data-invalid"),
    hasEmptyOption: control.tagName === "SELECT" && [...control.options].some((option) => option.value === ""),
  }))
  return sectionStatus(countFields(controls))
}

const GROUP_TITLES = {
  story: { title: "Contexte & problème", description: "Le point de départ : pour qui, pourquoi, avec quelles contraintes." },
  solution: { title: "Solution", description: "Ce que la solution apporte, en langage compréhensible par un non-développeur." },
  role: { title: "Mon rôle", description: "Ce que vous avez fait personnellement, et avec qui." },
  architecture: { title: "Architecture", description: "Vue simplifiée et non sensible de l'organisation technique." },
  outcome: { title: "Résultat & décisions", description: "Les sections vides ne s'affichent pas sur le site." },
}

function CaseStudyGroup({ group, values, prefix = "cs_", onEdit }) {
  return CASE_STUDY_FIELDS.filter((field) => field.group === group).map((field) => {
    const name = `${prefix}${field.key}`
    const defaultValue = formatField(field.kind, values?.[field.key])
    // French lists are edited item by item; the English version keeps plain text (filled by AutoTranslate).
    if (field.list && prefix === "cs_") {
      return (
        <ListField
          key={name}
          name={name}
          label={field.label}
          description={field.description}
          defaultValue={defaultValue}
          itemLabel={field.list.item}
          addLabel={field.list.add}
          onChange={onEdit}
        />
      )
    }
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
    <span className={cx("text-xs", over ? "text-red-600" : "text-navy/65")}>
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

export default function ProjectEditor({ project, suggestions, media, repositories, created, live = null, check = null, mediaCount = null, repositoryCount = null }) {
  const router = useRouter()
  const isNew = !project
  const action = saveProjectAction.bind(null, project?.id ?? null)
  // Creation keeps the native form action (it redirects to the new project).
  const [createState, formAction, isCreating] = useActionState(action, null)
  const { run } = useAction()
  const { ask, dialog } = useConfirm()
  const projectId = project?.id
  const formRef = useRef(null)
  const saver = useProjectSave({
    formRef,
    save: (data) => saveProjectAction(projectId, null, data),
    initialRevision: live?.revision ?? project?.revision ?? 0,
    enabled: !isNew,
    delay: AUTOSAVE_DELAY,
  })
  const state = isNew ? createState : saver.result
  const isPending = isNew ? isCreating : Boolean(saver.busyIntent)
  const [needsDisclosure, setNeedsDisclosure] = useState(
    project ? project.visibility === "private" || (project.contexts ?? []).includes("professional") || Boolean(project.organization) : true
  )
  const [intent, setIntent] = useState(null)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [slug, setSlug] = useState(project?.slug ?? "")
  const [seoTitle, setSeoTitle] = useState(project?.seoTitle ?? "")
  const [seoDescription, setSeoDescription] = useState(project?.seoDescription ?? "")
  const [activeSection, setActiveSection] = useState("general")
  const errors = state?.fieldErrors ?? {}
  const cs = project?.caseStudy ?? {}
  const en = project?.en ?? {}
  const status = state?.status ?? project?.status ?? "draft"
  const dirty = !isNew && saver.dirty
  const autosave = saver.status
  const hasPending = Boolean(live?.pendingRevisionAt) || Boolean(state?.pending) || (status === "published" && autosave.state === "saved")
  const issues = state?.issues ?? null
  // Progress of each section, recomputed from the form after every edit.
  const [statuses, setStatuses] = useState({})
  const statusFrame = useRef(0)
  const refreshStatuses = useCallback(() => {
    cancelAnimationFrame(statusFrame.current)
    statusFrame.current = requestAnimationFrame(() => {
      const next = {}
      for (const section of SECTIONS) {
        if (section.id === "media") next.media = mediaCount === null ? null : mediaCount > 0 ? "complete" : "empty"
        else if (section.id === "repositories") next.repositories = repositoryCount === null ? null : repositoryCount > 0 ? "complete" : "empty"
        else next[section.id] = readSectionStatus(document.getElementById(section.id))
      }
      setStatuses(next)
    })
  }, [mediaCount, repositoryCount])
  useEffect(() => {
    refreshStatuses()
    return () => cancelAnimationFrame(statusFrame.current)
  }, [refreshStatuses, state])

  const markDirty = () => {
    if (!isNew) saver.markEdited()
    refreshStatuses()
  }

  /**
   * Opens a section. Under 1024px only the active section is displayed (one at a time, the other
   * fields stay in the form and keep their values); on desktop the long page scrolls to it.
   */
  const selectSection = useCallback((id, { focus = null } = {}) => {
    setActiveSection(id)
    requestAnimationFrame(() => {
      const desktop = window.matchMedia(DESKTOP).matches
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const target = desktop ? document.getElementById(id) : formRef.current
      target?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" })
      if (focus) {
        focus.focus({ preventScroll: true })
        focus.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" })
      }
    })
  }, [])
  const sectionOf = (element) => (element instanceof Element ? element.closest("[data-editor-section]")?.getAttribute("data-editor-section") : null)
  const sectionProps = (id) => ({ "data-editor-section": id, "data-active": activeSection === id ? "" : undefined })

  // Feedback after each explicit save (autosave stays silent).
  useEffect(() => {
    if (!state?.at || state.silent) return
    if (state.issues) {
      toast.error("Publication impossible : voir les points à corriger en haut du formulaire.")
      formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" })
      return
    }
    if (state.conflict) {
      toast.error(state.error, { duration: 10000 })
      return
    }
    if (state.error) {
      toast.error(state.error)
      // First invalid field: its section is opened first (it may be hidden on mobile).
      const firstInvalid = formRef.current?.querySelector('[aria-invalid="true"]')
      const section = sectionOf(firstInvalid)
      if (section) requestAnimationFrame(() => selectSection(section, { focus: firstInvalid }))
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
  }, [state, router, projectId, selectSection])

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
      "github-partial": "Fiche préparée depuis GitHub avec les informations déjà connues (lecture du dépôt incomplète). Vérifiez-la ou utilisez « Rédiger avec l'IA ».",
      github: "Fiche préparée depuis GitHub. Vérifiez les informations, ajoutez vos captures, puis publiez.",
      restored: "Version précédente préparée en brouillon : relisez-la, puis publiez pour la remettre en ligne.",
      "restored-private": "Version précédente préparée en brouillon. Son lien GitHub, devenu privé, a été retiré. Relisez puis publiez.",
    }
    toast.success(messages[created] ?? "Réalisation créée. Vous pouvez maintenant ajouter des captures.", { duration: 8000 })
    router.replace(`/admin/projets/${project.id}`, { scroll: false })
  }, [created, project, router])

  // Tab close, reload and internal links ask before dropping unsaved edits.
  useLeaveGuard(dirty)

  /** Existing project: every save goes through the serialized controller. */
  const onSubmit = (event) => {
    if (isNew) return
    event.preventDefault()
    const value = event.nativeEvent?.submitter?.value || intent || "save"
    saver.saveNow(value)
  }

  const saveLabel =
    autosave.state === "saving"
      ? "Enregistrement…"
      : autosave.state === "paused" || autosave.state === "conflict" || autosave.state === "error"
        ? autosave.message
        : dirty
          ? "Modifications non enregistrées"
          : isNew
            ? "Nouvelle réalisation"
            : status === "published" && hasPending
              ? "Brouillon enregistré — non publié"
              : "Tout est enregistré"

  // Desktop: highlight the section in view (on mobile only the active section is displayed).
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!window.matchMedia(DESKTOP).matches) return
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

  // Links such as /admin/projets/:id#media-section open the section that holds the anchor.
  useEffect(() => {
    const hash = window.location.hash.slice(1)
    const target = hash ? document.getElementById(decodeURIComponent(hash)) : null
    const section = sectionOf(target)
    if (!section) return
    requestAnimationFrame(() => {
      setActiveSection(section)
      requestAnimationFrame(() => target.scrollIntoView({ block: "start" }))
    })
  }, [])

  // The clicked button sends its own name="intent" value with the form data.
  const submitWith = (value) => () => setIntent(value)

  return (
    <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
      <MobileSectionPicker sections={SECTIONS} active={activeSection} statuses={statuses} onSelect={selectSection} />
      <DesktopSectionNav sections={SECTIONS} active={activeSection} statuses={statuses} onSelect={selectSection} />

      <form
        ref={formRef}
        action={isNew ? formAction : undefined}
        onSubmit={onSubmit}
        onChange={markDirty}
        noValidate
        data-editor-paged=""
        className="min-w-0 scroll-mt-40 space-y-5 pb-28 lg:scroll-mt-8"
      >
        <IssuesPanel issues={issues} />
        {live?.reviewReason && (
          <Callout
            role="status"
            tone="warning"
            icon={AlertTriangle}
            actions={
              <Button variant="secondary" size="sm" onClick={() => run(() => clearReviewReasonAction(project.id), { success: "Fiche marquée comme vérifiée." })}>
                <ShieldCheck size={15} aria-hidden="true" />
                J&apos;ai vérifié
              </Button>
            }
          >
            {live.reviewReason}
          </Callout>
        )}
        {live?.aiFill && (
          <AiProposalsPanel
            projectId={project.id}
            autoOpen={Boolean(live.autoAi)}
            prepare={() => saver.flush()}
            getRevision={() => saver.revisionRef.current}
            onApplied={(result) => {
              saver.adoptRevision(result?.revision)
              // Applied fields change the form from outside: reload it (nothing unsaved remains).
              window.location.reload()
            }}
          />
        )}
        {status === "published" && (hasPending || live?.hasPrevious) && (
          <Callout
            tone="info"
            icon={History}
            actions={
              <>
                {hasPending && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      ask({
                        title: "Abandonner les modifications en attente ?",
                        description: "Le formulaire et les captures reviendront à la version en ligne.",
                        confirmLabel: "Abandonner",
                        onConfirm: () => run(() => discardPendingRevisionAction(project.id, saver.revisionRef.current), { success: "Modifications abandonnées.", onDone: () => window.location.reload(), refresh: false }),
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
                        description: "La version publiée avant la dernière publication est préparée en brouillon, avec ses captures. Elle passe par les vérifications actuelles et ne remplace la version en ligne qu'à la publication.",
                        confirmLabel: "Restaurer",
                        onConfirm: () => run(() => restorePreviousRevisionAction(project.id, saver.revisionRef.current), {
                            // Full reload on purpose: the form fields must restart from the restored values.
                            onDone: (result) => window.location.assign(`/admin/projets/${project.id}?created=${result?.message?.includes("GitHub") ? "restored-private" : "restored"}`),
                            refresh: false,
                          }),
                      })
                    }
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    Restaurer la version précédente
                  </Button>
                )}
              </>
            }
          >
            {hasPending
              ? "Modifications en attente : la version en ligne reste inchangée jusqu'à « Publier les modifications »."
              : "Une version précédente est disponible."}
          </Callout>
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
        <FormSection id="general" title="Général" description="Ce que les visiteurs voient en premier sur la carte du projet." {...sectionProps("general")}>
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

        <FormSection id="participation" title="Participation" description="Présentez honnêtement votre rôle : le travail de l'équipe et le vôtre sont distingués sur le site." {...sectionProps("participation")}>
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
            <p className="-mt-1 mb-2 text-xs text-navy/65">Indépendant de la catégorie technique. Plusieurs choix possibles.</p>
            <div className="flex flex-wrap gap-2">
              {PROJECT_CONTEXTS.map((context) => (
                <label key={context.value} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-navy has-checked:border-accent has-checked:bg-accent/5 has-focus-visible:ring-2 has-focus-visible:ring-accent/30">
                  <input
                    type="checkbox"
                    name="contexts"
                    value={context.value}
                    defaultChecked={(project?.contexts ?? []).includes(context.value)}
                    onChange={(event) => {
                      if (context.value === "professional") setNeedsDisclosure((value) => value || event.target.checked)
                    }}
                    className="h-5 w-5 accent-accent"
                  />
                  {context.label}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="text-xs text-navy/65">
            Votre rôle détaillé se renseigne dans « Mon rôle ». Il est obligatoire pour publier un projet réalisé en équipe ou une contribution.
          </p>
        </FormSection>

        {["role", "story", "solution", "architecture"].map((group) => (
          <FormSection key={group} id={group} title={GROUP_TITLES[group].title} description={GROUP_TITLES[group].description} {...sectionProps(group)}>
            <CaseStudyGroup group={group} values={cs} onEdit={markDirty} />
          </FormSection>
        ))}

        <FormSection
          id="technologies"
          title="Technologies"
          description="Affichées après le problème et la solution. Les suggestions viennent de la page Technologies."
          {...sectionProps("technologies")}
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

        <FormSection id="outcome" title={GROUP_TITLES.outcome.title} description={GROUP_TITLES.outcome.description} {...sectionProps("outcome")}>
          <CaseStudyGroup group="outcome" values={cs} onEdit={markDirty} />
        </FormSection>

        <section id="media" className="scroll-mt-36 lg:scroll-mt-24" {...sectionProps("media")}>
          {media ?? (
            <FormSection id="media-placeholder" title="Captures" description="Captures d'écran anonymisées du projet.">
              <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center text-sm text-navy/60">
                Enregistrez d&apos;abord le brouillon pour pouvoir ajouter des captures.
              </p>
            </FormSection>
          )}
        </section>

        <section id="repositories" className="scroll-mt-36 lg:scroll-mt-24" {...sectionProps("repositories")}>
          {repositories}
        </section>

        <FormSection id="seo" title="SEO & appel à l'action" description="Facultatif : des valeurs par défaut sont utilisées si ces champs sont vides." {...sectionProps("seo")}>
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
          <p className="text-xs text-navy/65">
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

        <FormSection id="english" title="Version anglaise" description="Facultatif : chaque champ vide reprend le texte français sur /en." {...sectionProps("english")}>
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

        <FormSection id="visibility" title="Confidentialité & publication" description="Le statut se change avec les boutons en bas de page. Par défaut, rien de confidentiel n'est affiché." {...sectionProps("visibility")}>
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
              <input type="checkbox" name="disclosureConfirmed" defaultChecked={Boolean(project?.disclosureConfirmedAt)} className="mt-0.5 h-5 w-5 shrink-0 accent-accent" />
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

        <SectionStepper sections={SECTIONS} active={activeSection} onSelect={selectSection} />

        <div className="admin-actionbar fixed inset-x-0 bottom-(--admin-bottom-space) z-30 border-t border-gray-200 bg-white/95 backdrop-blur transition-[left] duration-(--pm-duration-component) ease-(--pm-ease-expo) lg:left-(--admin-sidebar-w)">
          {/* Save state, announced on every screen size (mobile included). */}
          <p
            role="status"
            aria-live="polite"
            className={cx("px-3 pt-2 text-xs sm:hidden", dirty || autosave.state === "conflict" || autosave.state === "error" ? "text-amber-700" : "text-navy/65")}
          >
            {saveLabel}
          </p>
          <p className="sr-only hidden sm:block" aria-live="polite">{saveLabel}</p>
          <div className="mx-auto flex max-w-6xl items-center gap-1.5 px-3 pt-2 pb-3 sm:gap-2 sm:px-6 sm:py-3 lg:px-10 max-sm:[&>button]:min-w-0 max-sm:[&>button]:flex-1 max-sm:[&>button]:gap-1.5 max-sm:[&>button]:px-2">
            <div className="mr-auto hidden min-w-0 items-center gap-2 text-sm sm:flex">
              <StatusBadge status={status} />
              <span className={cx("truncate", dirty ? "text-amber-700" : "text-navy/65")}>{saveLabel}</span>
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
