import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"
import { ButtonLink, Container, Eyebrow, TechLine, TextLink } from "@/shared/ui/primitives"
import { ProjectBadges, ProjectVisual } from "../ProjectCards"
import { localePath } from "@/shared/i18n/config"
import { projectHighlights } from "@/features/projects/domain/presentation"

/**
 * Featured project of a seasonal edition, right after the edition hero.
 * Same data and order as the classic home (first featured project of the
 * admin, then the next featured ones), three stagings:
 *   atelier  a piece put in the light: the real capture large and centred
 *            under a soft light, its outcome next to the title
 *   aube     an opening on a real product, on the ivory surface: capture in
 *            a wide mat, a concrete summary of what it is used for; the dark
 *            site rises below as an arch
 *   chapitre a selection: one published project takes the main place, the
 *            following ones stay easy to browse; no invented dates or figures
 *
 * @param {{ edition: "atelier" | "aube" | "chapitre", project: object, more?: object[], locale: string, dict: object }} props
 */
export default function EditionFeatured({ edition, project, more = [], locale, dict }) {
  if (!project) return null
  const labels = dict.home.featured
  const { work } = dict
  const cs = project.caseStudy ?? {}
  const href = localePath(locale, `/work/${project.slug}`)
  const result = cs.results?.[0]
  const sketchLabel = dict.hero.showcase.sketchNote

  const visual = (sizes) => (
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
      <ProjectVisual project={project} zoomOnHover sketchLabel={sketchLabel} sizes={sizes} />
    </Link>
  )

  const cta = (
    <ButtonLink href={href} arrow className="shrink-0" data-track="case_study_open" data-track-project={project.slug} data-track-from="featured">
      {labels.cta}
      <span className="sr-only"> — {project.title}</span>
    </ButtonLink>
  )

  const title = (
    <h2 id="featured-project" className="ef-title">
      {project.title}
    </h2>
  )

  if (edition === "aube") {
    const highlights = projectHighlights(project, 3)
    return (
      <section aria-labelledby="featured-project" data-tone="paper" data-edition-featured="aube" className="edition-featured">
        <Container className="ef-grid">
          <div className="ef-visual">
            <div className="ef-mat">{visual("(max-width: 1024px) 92vw, 680px")}</div>
          </div>
          <div className="ef-copy">
            <Eyebrow className="ef-eyebrow">{labels.eyebrow}</Eyebrow>
            <div className="ef-badges">
              <ProjectBadges project={project} work={work} />
            </div>
            {title}
            {cs.headline && <p className="ef-headline">{cs.headline}</p>}
            {project.summary && (
              <div className="ef-usage">
                <p className="ef-label">{dict.edition.usage}</p>
                <p className="ef-text">{project.summary}</p>
              </div>
            )}
            {highlights.length > 0 && (
              <ul aria-label={labels.highlights} className="ef-points">
                {highlights.map((item) => (
                  <li key={item}>
                    <Check size={16} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="ef-actions">{cta}</div>
          </div>
        </Container>
        <span aria-hidden="true" className="ef-threshold" />
      </section>
    )
  }

  if (edition === "chapitre") {
    return (
      <section aria-labelledby="featured-project" data-tone="ink" data-edition-featured="chapitre" className="edition-featured">
        <Container>
          <div className="ef-head">
            <Eyebrow className="ef-eyebrow">{dict.edition.selectionEyebrow}</Eyebrow>
            <TextLink href={localePath(locale, "/work")} className="shrink-0">
              {dict.home.selectedWork.viewAll}
            </TextLink>
          </div>
          <div className="ef-grid">
            <article className="ef-main">
              <div className="ef-visual">{visual("(max-width: 1024px) 92vw, 760px")}</div>
              <div className="ef-copy">
                <div className="ef-badges">
                  <ProjectBadges project={project} work={work} />
                </div>
                {title}
                {cs.headline && <p className="ef-headline">{cs.headline}</p>}
                <div className="ef-actions">
                  {cta}
                  <TechLine items={project.technologies} label={work.stackLabel} />
                </div>
              </div>
            </article>
            {more.length > 0 && (
              <div className="ef-aside">
                <h3 className="ef-aside-title">{dict.edition.selectionMore}</h3>
                <ul className="ef-list">
                  {more.map((item) => (
                    <li key={item.slug}>
                      <Link
                        href={localePath(locale, `/work/${item.slug}`)}
                        data-track="case_study_open"
                        data-track-project={item.slug}
                        data-track-from="selection"
                        className="ef-item group"
                      >
                        <span className="ef-item-visual">
                          <ProjectVisual project={item} share={false} sketchLabel={sketchLabel} sizes="(max-width: 640px) 40vw, 200px" />
                        </span>
                        <span className="ef-item-text">
                          <span className="ef-item-meta">{work.categories[item.category]}</span>
                          <span className="ef-item-title">{item.title}</span>
                          {item.caseStudy?.headline && <span className="ef-item-headline">{item.caseStudy.headline}</span>}
                        </span>
                        <ArrowRight size={16} aria-hidden="true" className="ef-item-arrow" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Container>
      </section>
    )
  }

  // atelier
  return (
    <section aria-labelledby="featured-project" data-tone="ink" data-edition-featured="atelier" className="edition-featured">
      <span aria-hidden="true" className="ef-thread" />
      <Container>
        <div className="ef-stage">
          <span aria-hidden="true" className="ef-light" />
          <div className="ef-visual">{visual("(max-width: 1024px) 92vw, 960px")}</div>
        </div>
        <div className="ef-grid">
          <div className="ef-copy">
            <Eyebrow className="ef-eyebrow">{labels.eyebrow}</Eyebrow>
            <div className="ef-badges">
              <ProjectBadges project={project} work={work} />
            </div>
            {title}
            {cs.headline && <p className="ef-headline">{cs.headline}</p>}
          </div>
          <div className="ef-outcome">
            {result ? (
              <>
                <p className="ef-label">{labels.result}</p>
                <p className="ef-text">{result}</p>
              </>
            ) : (
              project.summary && <p className="ef-text">{project.summary}</p>
            )}
            <div className="ef-actions">
              {cta}
              <TechLine items={project.technologies} label={work.stackLabel} />
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
