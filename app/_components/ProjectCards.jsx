import Link from "next/link"
import { ArrowRight, ArrowUpRight, Check, Lock } from "lucide-react"
import { PhoneFrame, ProductWindow, sketchVariant } from "./ProductFrames"
import { ButtonLink, Eyebrow, Reveal, Tag, TechLine } from "@/shared/ui/primitives"
import SplitText from "@/shared/motion/text/SplitText"
import RollingText from "@/shared/motion/text/RollingText"
import SpotlightCard from "@/shared/motion/interactions/SpotlightCard"
import StickyStory from "@/shared/motion/scroll/StickyStory"
import HolographicCard from "@/shared/motion/interactions/HolographicCard"
import BorderBeam from "@/shared/motion/interactions/BorderBeam"
import Pin3D from "@/shared/motion/interactions/Pin3D"
import { SharedElement } from "@/shared/motion/transitions/PageTransition"
import { localePath } from "@/shared/i18n/config"
import { isPrivateProject, projectHighlights } from "@/features/projects/domain/presentation"

/** Projects whose main screen has a mobile counterpart worth showing (QR cards, tickets). */
const MOBILE_COMPANION = new Set(["scout-ascci", "vedem-ticket"])

const caseStudyHref = (locale, project) => localePath(locale, `/work/${project.slug}`)

/** View-transition name shared by a project's visual on every page (thumbnail → case study). */
export const projectTransitionName = (project) => `project-${project.slug}`

export function ProjectBadges({ project, work }) {
  const isPrivate = isPrivateProject(project)
  const internal = isPrivate && (project.category === "business" || project.category === "ai")
  return (
    <div className="flex flex-wrap gap-2">
      <Tag tone="accent">{internal ? work.internalBadge : work.categories[project.category]}</Tag>
      {isPrivate ? (
        <Tag tone="muted">
          <Lock size={12} aria-hidden="true" />
          {work.privateBadge}
        </Tag>
      ) : (
        <Tag tone="muted">{work.publicBadge}</Tag>
      )}
    </div>
  )
}

function HighlightList({ items, label, className = "" }) {
  if (!items.length) return null
  return (
    <ul aria-label={label} className={`space-y-2 text-sm text-white/75 ${className}`}>
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <Check size={16} className="mt-0.5 shrink-0 text-accent-light" aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Visual composition of a project: real screenshot when available, otherwise
 * the product schematic, plus a phone companion for mobile-first features.
 * - reveal: image curtain on scroll (S3) — the frame opens, the content zooms out.
 * - share: the visual morphs into the case study hero on navigation (View Transitions).
 */
export function ProjectVisual({ project, priority = false, sizes, zoomOnHover = false, sketchLabel, reveal = false, share = true }) {
  const cover = project.images?.[0]
  const variant = sketchVariant(project)
  const withPhone = !cover && MOBILE_COMPANION.has(project.slug)
  const alt = cover ? project.title : `${sketchLabel ?? ""} — ${project.title}`.replace(/^ — /, "")

  const visual = (
    <div className={`relative ${withPhone ? "pr-[14%] pb-[6%]" : ""}`}>
      <ProductWindow
        image={cover}
        alt={alt}
        label={project.title}
        isPrivate={isPrivateProject(project)}
        variant={variant}
        priority={priority}
        sizes={sizes}
        zoomOnHover={zoomOnHover}
      />
      {withPhone && <PhoneFrame className="absolute right-0 bottom-0 w-[24%] max-w-36" />}
    </div>
  )
  const shared = share ? <SharedElement name={projectTransitionName(project)}>{visual}</SharedElement> : visual
  if (!reveal) return shared
  return (
    <div data-reveal="image" style={{ "--reveal-radius": "0.75rem", "--reveal-duration": "1100ms", "--reveal-ease": "var(--pm-ease-mask)" }}>
      {shared}
    </div>
  )
}

/**
 * Home "featured project": a scroll story (no scroll-jacking).
 * Desktop: the visual stays sticky while the steps Problem → Solution → Key
 * points → Result scroll by; the step crossing the middle lights up and the
 * visual's label follows it. Mobile / reduced motion: the same content stacked,
 * every step fully visible.
 */
export function FeaturedProject({ project, locale, dict }) {
  const { work } = dict
  const labels = dict.home.featured
  const cs = project.caseStudy ?? {}
  const highlights = projectHighlights(project, 4)
  const result = cs.results?.[0]
  const href = caseStudyHref(locale, project)

  const steps = [
    cs.problem && { key: "problem", label: labels.problem, body: <p className="text-base leading-relaxed text-white/75 sm:text-lg">{cs.problem}</p> },
    cs.solution && { key: "solution", label: labels.solution, body: <p className="text-base leading-relaxed text-white/75 sm:text-lg">{cs.solution}</p> },
    highlights.length > 0 && {
      key: "highlights",
      label: labels.highlights,
      body: (
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {highlights.map((item) => (
            <li key={item} className="flex gap-2.5 rounded-control border border-line bg-white/3 p-3 text-sm leading-snug text-white/85">
              <Check size={16} className="mt-0.5 shrink-0 text-accent-light" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      ),
    },
    result && { key: "result", label: labels.result, body: <p className="text-base leading-relaxed text-white/75 sm:text-lg">{result}</p> },
  ].filter(Boolean)

  return (
    <section aria-labelledby="featured-project" data-tone="ink" className="relative py-20 sm:py-28">
      <StickyStory className="featured-story mx-auto grid w-full max-w-page items-start gap-10 px-4 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="lg:sticky lg:top-24">
          <Link
            href={href}
            tabIndex={-1}
            aria-hidden="true"
            data-track="case_study_open"
            data-track-project={project.slug}
            data-track-from="featured_visual"
            data-cursor="view"
            data-cursor-label={dict.cursor?.view}
            className="group block"
          >
            {/* V2: the composition changes with the active step (data-story-index):
                problem = desaturated blueprint in perspective, solution = straight and
                in colour, key points = zoomed with a light beam, result = lifted. */}
            <div className="featured-visual relative">
              <BorderBeam variant="beam" duration={5200} className="featured-visual-frame rounded-[0.9rem]">
                <ProjectVisual project={project} zoomOnHover reveal sketchLabel={dict.hero.showcase.sketchNote} sizes="(max-width: 1024px) 92vw, 620px" />
              </BorderBeam>
              <svg aria-hidden="true" fill="none" className="featured-blueprint pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 62" preserveAspectRatio="none">
                <path d="M0 10H100M0 31H100M0 52H100M20 0V62M50 0V62M80 0V62" />
                <rect x="6" y="6" width="40" height="22" rx="1" />
                <rect x="54" y="34" width="40" height="22" rx="1" />
                <path d="M46 17H58V34" />
              </svg>
            </div>
          </Link>
          {/* Visual annotation following the active step (desktop). */}
          {steps.length > 1 && (
            <div aria-hidden="true" className="mt-5 hidden items-center gap-4 lg:flex">
              <div className="relative h-px flex-1 overflow-hidden bg-white/10">
                <span className="featured-progress absolute inset-0 origin-left bg-accent-light" />
              </div>
              <div data-story-panel="" className="font-heading text-sm font-semibold text-white">
                {steps.map((step, index) => (
                  <span key={step.key} {...(index === 0 ? { "data-active": "" } : {})} className="whitespace-nowrap">
                    <span className="text-accent-light">{String(index + 1).padStart(2, "0")}</span> · {step.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <Reveal variant="fade">
            <Eyebrow>{labels.eyebrow}</Eyebrow>
            <div className="mt-5">
              <ProjectBadges project={project} work={work} />
            </div>
          </Reveal>
          <SplitText
            as="h2"
            id="featured-project"
            text={project.title}
            className="mt-5 font-heading text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl lg:text-6xl"
          />
          {cs.headline && (
            <Reveal as="p" delay={200} className="mt-4 text-lg leading-snug text-pretty text-accent-light sm:text-xl">
              {cs.headline}
            </Reveal>
          )}

          <dl className="mt-10">
            {steps.map((step, index) => (
              <div key={step.key} data-story-step="" className="featured-step relative border-t border-line py-7 lg:py-10">
                <dt className="flex items-baseline gap-3 text-xs font-semibold tracking-[0.16em] text-white/70 uppercase">
                  <span className="font-heading text-sm tracking-normal text-accent-light">{String(index + 1).padStart(2, "0")}</span>
                  {step.label}
                </dt>
                <dd className="mt-3">{step.body}</dd>
              </div>
            ))}
          </dl>

          <Reveal className="mt-4 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:gap-6">
            <ButtonLink href={href} arrow className="shrink-0" data-track="case_study_open" data-track-project={project.slug} data-track-from="featured">
              {labels.cta}
              <span className="sr-only"> — {project.title}</span>
            </ButtonLink>
            <TechLine items={project.technologies} label={work.stackLabel} />
          </Reveal>
        </div>
      </StickyStory>
    </section>
  )
}

/**
 * Main project card: visual first, business value, proof points, technologies last.
 * `layout`: "tall" (default), "wide" (visual and text side by side from lg).
 * Pointer spotlight + border glow on hover (fine pointers), image curtain on scroll.
 */
export function ProjectCard({ project, locale, work, sketchLabel, headingLevel = "h3", priority = false, layout = "tall" }) {
  const Heading = headingLevel
  const cs = project.caseStudy ?? {}
  const href = caseStudyHref(locale, project)
  const highlights = projectHighlights(project, 3)
  const wide = layout === "wide"

  return (
    <SpotlightCard
      as="article"
      className={`group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface/50 shadow-card transition-surface hover-lift focus-within:border-white/25 hover:border-white/20 hover:bg-surface/80 ${
        wide ? "lg:grid lg:grid-cols-[1.25fr_1fr] lg:items-center" : ""
      }`}
    >
      <div className={`p-3 pb-0 xs:p-4 xs:pb-0 sm:p-5 sm:pb-0 ${wide ? "lg:p-6" : ""}`}>
        <ProjectVisual
          project={project}
          priority={priority}
          zoomOnHover
          reveal
          sketchLabel={sketchLabel}
          sizes={wide ? "(max-width: 1024px) 92vw, 640px" : "(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 520px"}
        />
      </div>

      <div className={`flex flex-1 flex-col gap-4 p-5 sm:p-6 ${wide ? "lg:p-10" : ""}`}>
        <p className="text-xs font-medium text-white/55">
          {work.categories[project.category]}
          {isPrivateProject(project) && (
            <>
              {" · "}
              <Lock size={11} aria-hidden="true" className="inline align-[-1px]" /> {work.privateBadge}
            </>
          )}
        </p>

        <div>
          <Heading className={`font-heading font-semibold tracking-tight text-white ${wide ? "text-2xl sm:text-3xl" : "text-xl sm:text-[1.5rem]"}`}>
            <Link
              href={href}
              data-track="case_study_open"
              data-track-project={project.slug}
              data-track-from="card"
              className="after:absolute after:inset-0 after:z-2 after:content-[''] focus-visible:outline-none"
            >
              {project.title}
            </Link>
          </Heading>
          {cs.headline && <p className="mt-1.5 text-[15px] leading-snug text-pretty text-white/75">{cs.headline}</p>}
        </div>

        <HighlightList items={highlights} label={work.highlightsLabel} />

        <div className="mt-auto flex items-end justify-between gap-4 border-t border-line pt-4">
          <TechLine items={project.technologies} label={work.stackLabel} />
          <span
            aria-hidden="true"
            className="card-arrow inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 text-accent-light transition-surface group-hover:border-accent-light/60 group-hover:bg-accent group-hover:text-white"
          >
            <ArrowRight size={16} className="card-arrow-icon" />
          </span>
        </div>
      </div>
      {/* Keyboard focus ring for the stretched link, drawn on the whole card. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-3 rounded-card opacity-0 ring-2 ring-accent-light transition-opacity group-has-[a:focus-visible]:opacity-100"
      />
    </SpotlightCard>
  )
}

/**
 * Compact project card for the stacked-cards scene (V2, R2-13): visual and
 * essentials only — the details live in the case study, so a card always
 * fits the viewport and is never left half-covered with unread content.
 * The visual tilts in 3D (HolographicCard); the text block stays flat.
 */
export function ProjectStackCard({ project, locale, work, sketchLabel, index, total, cursorLabel }) {
  const cs = project.caseStudy ?? {}
  const href = caseStudyHref(locale, project)
  return (
    <article
      data-stack-card=""
      className="group relative grid overflow-hidden rounded-panel border border-white/10 bg-[linear-gradient(150deg,#12263c_0%,#0b1726_60%,#0a1a33_100%)] shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)] lg:grid-cols-[1.25fr_1fr]"
    >
      <HolographicCard maxTilt={10} glare={0.3} className="p-4 sm:p-6 lg:p-8" data-cursor="view" data-cursor-label={cursorLabel}>
        <ProjectVisual project={project} sketchLabel={sketchLabel} sizes="(max-width: 1024px) 92vw, 640px" />
      </HolographicCard>
      <div className="flex flex-col gap-4 border-t border-white/8 p-5 sm:p-7 lg:border-t-0 lg:border-l lg:p-10">
        <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.18em] text-white/55 uppercase">
          <span className="font-heading text-3xl tracking-[-0.04em] text-accent-light sm:text-4xl">{String(index + 1).padStart(2, "0")}</span>
          <span aria-hidden="true" className="text-white/30">/ {String(total).padStart(2, "0")}</span>
          <span className="ml-auto text-right">{work.categories[project.category]}</span>
        </p>
        <h3 className="font-heading text-2xl font-semibold tracking-tight text-white sm:text-3xl lg:text-4xl">
          <Link
            href={href}
            data-track="case_study_open"
            data-track-project={project.slug}
            data-track-from="stack"
            className="after:absolute after:inset-0 after:z-4 after:content-[''] focus-visible:outline-none"
          >
            {project.title}
          </Link>
        </h3>
        {cs.headline && <p className="text-[15px] leading-snug text-pretty text-white/75 sm:text-base">{cs.headline}</p>}
        <div className="mt-auto flex items-end justify-between gap-4 border-t border-line pt-4">
          <TechLine items={project.technologies} label={work.stackLabel} />
          <span
            aria-hidden="true"
            className="card-arrow inline-flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 text-accent-light transition-surface group-hover:border-accent-light/60 group-hover:bg-accent group-hover:text-white"
          >
            <ArrowRight size={16} className="card-arrow-icon" />
          </span>
        </div>
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-5 rounded-panel opacity-0 ring-2 ring-accent-light transition-opacity group-has-[a:focus-visible]:opacity-100"
      />
    </article>
  )
}

/**
 * Slide of the horizontal gallery (/work, V2): large visual on a 3D pin
 * (tilts back, floating label on a beam, rings), big animated number, title
 * and call to action. The visual drifts inside the slide (data-gallery-parallax).
 */
export function ProjectGallerySlide({ project, locale, work, sketchLabel, index, total, cursorLabel }) {
  const cs = project.caseStudy ?? {}
  const href = caseStudyHref(locale, project)
  return (
    <li data-gallery-item="" className="gallery-slide group relative w-[86vw] sm:w-[74vw] lg:w-[min(72vw,68rem)]">
      <article className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:gap-10">
        <Link href={href} tabIndex={-1} aria-hidden="true" data-cursor="view" data-cursor-label={cursorLabel} className="block">
          <Pin3D label={work.readCaseStudy} tilt={32} className="rounded-[0.9rem]">
            <div data-gallery-parallax="40">
              <ProjectVisual project={project} sketchLabel={sketchLabel} sizes="(max-width: 1024px) 86vw, 620px" />
            </div>
          </Pin3D>
        </Link>
        <div className="relative">
          <p aria-hidden="true" className="gallery-number font-heading text-[5.5rem] leading-none font-extrabold tracking-[-0.06em] sm:text-[8rem]">
            {String(index + 1).padStart(2, "0")}
          </p>
          <p className="mt-2 text-xs font-semibold tracking-[0.18em] text-white/55 uppercase">
            {work.categories[project.category]} · {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
          </p>
          <h3 className="mt-3 font-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">{project.title}</h3>
          {cs.headline && <p className="mt-3 text-base leading-snug text-pretty text-white/70">{cs.headline}</p>}
          <ButtonLink
            href={href}
            arrow
            className="mt-6"
            data-track="case_study_open"
            data-track-project={project.slug}
            data-track-from="gallery"
          >
            {work.readCaseStudy}
            <span className="sr-only"> — {project.title}</span>
          </ButtonLink>
        </div>
      </article>
    </li>
  )
}

/**
 * "Next project" at the end of a case study: an editorial transition — the
 * title is set in large type and the visual morphs into the next case study.
 */
export function NextProjectCard({ project, locale, label, sketchLabel }) {
  const cs = project.caseStudy ?? {}
  return (
    <Link
      href={caseStudyHref(locale, project)}
      data-track="case_study_open"
      data-track-project={project.slug}
      data-track-from="next_project"
      className="group grid items-center gap-8 overflow-hidden rounded-panel border border-line bg-surface/50 p-5 shadow-card transition-surface hover:border-white/20 hover:bg-surface/80 sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12 lg:p-10"
    >
      <div className="order-2 lg:order-1">
        <p className="text-xs font-semibold tracking-[0.18em] text-accent-light uppercase">{label}</p>
        <SplitText
          as="p"
          text={project.title}
          className="mt-4 font-heading text-4xl font-bold tracking-[-0.03em] text-white sm:text-5xl lg:text-6xl"
        />
        {cs.headline && <p className="mt-3 max-w-md text-base leading-snug text-white/70">{cs.headline}</p>}
        <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent-light group-hover:text-white">
          <RollingText className="pm-roll-host">{label}</RollingText>
          <ArrowRight size={16} aria-hidden="true" className="arrow-nudge" />
        </span>
      </div>
      <div className="order-1 lg:order-2">
        <ProjectVisual project={project} zoomOnHover reveal sketchLabel={sketchLabel} sizes="(max-width: 1024px) 92vw, 560px" />
      </div>
    </Link>
  )
}

/** Compact entry for earlier / secondary projects (used by ArchiveList). */
export function ArchiveProjectItem({ project, locale, work, index = 0 }) {
  const cs = project.caseStudy ?? {}
  const hasCase = Object.keys(cs).length > 0
  return (
    <li
      style={{ "--i": index }}
      data-preview={project.images?.[0]?.url}
      className="archive-row group relative grid gap-3 border-t border-line py-6 last:border-b sm:grid-cols-[3rem_1fr_auto] sm:items-baseline sm:gap-6 sm:py-8"
    >
      <span aria-hidden="true" className="font-heading text-sm font-semibold text-white/60 transition-surface group-hover:text-accent-light">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="archive-title font-heading text-2xl font-semibold tracking-tight text-white sm:text-[1.75rem]">{project.title}</h3>
          <span className="text-xs font-medium text-white/50">
            {work.categories[project.category]} · {isPrivateProject(project) ? work.privateBadge : work.publicBadge}
          </span>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-white/65 sm:text-[15px]">{project.summary}</p>
        <TechLine items={project.technologies} label={work.stackLabel} />
      </div>
      <div className="flex shrink-0 flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
        {hasCase && (
          <Link
            href={caseStudyHref(locale, project)}
            data-track="case_study_open"
            data-track-project={project.slug}
            data-track-from="archive"
            className="group/link inline-flex min-h-11 items-center gap-1.5 text-accent-light transition-surface hover:text-white"
          >
            <RollingText>{work.readCaseStudy}</RollingText>
            <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover/link:translate-x-0.5" />
            <span className="sr-only"> — {project.title}</span>
          </Link>
        )}
        {project.publicUrl && (
          <a
            href={project.publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group/link inline-flex min-h-11 items-center gap-1 text-white/70 transition-surface hover:text-white"
          >
            <RollingText>{work.visitSite}</RollingText>
            <ArrowUpRight size={14} aria-hidden="true" className="transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
            <span className="sr-only"> — {project.title}</span>
          </a>
        )}
      </div>
    </li>
  )
}
