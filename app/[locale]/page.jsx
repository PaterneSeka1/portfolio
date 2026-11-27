import Link from "next/link"
import Hero from "../_components/Hero"
import InfraFlow from "../_components/InfraFlow"
import MethodTimeline from "../_components/MethodTimeline"
import PathCards from "../_components/PathCards"
import ExpertiseIllustration from "../_components/ExpertiseIllustration"
import SpotlightCard from "../_components/motion/interactions/SpotlightCard"
import InfiniteMarquee from "../_components/motion/visuals/InfiniteMarquee"
import { BENTO_CLASS, bentoSpans } from "../../lib/layout"
import { FeaturedProject, ProjectCard } from "../_components/ProjectCards"
import { Container, Icon, Reveal, SectionHeader, TextLink } from "../_components/ui"
import { getDictionary } from "../../lib/i18n"
import { localePath } from "../../lib/i18n/config"
import { getLocalizedProfile } from "../../lib/db/profile"
import { getProjects } from "../../lib/db/projects"
import { pickShowcaseProjects, projectGridSlot } from "../../lib/projects"
import { SITE_URL, absoluteUrl } from "../../lib/seo"

export const dynamic = "force-dynamic"

export default async function Home({ params }) {
  const { locale } = await params
  const dict = getDictionary(locale)
  const [profile, projects] = await Promise.all([getLocalizedProfile(locale), getProjects(locale)])
  const { home } = dict

  // The first featured project (admin order) is the spotlight; the next three are the cards.
  const featuredProjects = projects.filter((project) => project.featured)
  const [spotlight, ...selected] = featuredProjects
  const cards = selected.slice(0, 3)
  const projectBySlug = new Map(projects.map((project) => [project.slug, project]))
  const buildSpans = bentoSpans(home.build.items.length, [3, 3, 2, 2, 2])

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: profile.name,
        jobTitle: profile.title,
        description: profile.promise,
        email: `mailto:${profile.email}`,
        address: { "@type": "PostalAddress", addressLocality: "Abidjan", addressCountry: "CI" },
        url: SITE_URL,
        image: profile.heroPhoto ? absoluteUrl(profile.heroPhoto) : undefined,
        sameAs: [profile.github, profile.linkedin].filter(Boolean),
        knowsAbout: dict.hero.focus,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: profile.name,
        url: SITE_URL,
        inLanguage: ["fr", "en"],
        publisher: { "@id": `${SITE_URL}/#person` },
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Hero locale={locale} profile={profile} dict={dict} showcase={pickShowcaseProjects(projects)} />

      {spotlight && <FeaturedProject project={spotlight} locale={locale} dict={dict} />}

      {cards.length > 0 && (
        <section aria-labelledby="selected-work" className="border-t border-line py-20 sm:py-28">
          <Container>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeader
                id="selected-work"
                eyebrow={home.selectedWork.eyebrow}
                title={home.selectedWork.title}
                intro={home.selectedWork.intro}
              />
              <TextLink href={localePath(locale, "/work")} className="shrink-0">
                {home.selectedWork.viewAll}
              </TextLink>
            </div>
            <ul className="mt-14 grid gap-6 lg:grid-cols-12 lg:gap-8">
              {cards.map((project, index) => {
                const slot = projectGridSlot(index, cards.length)
                return (
                  <Reveal as="li" key={project.slug} index={index % 2} className={slot.className}>
                    <ProjectCard
                      project={project}
                      locale={locale}
                      work={dict.work}
                      layout={slot.layout}
                      sketchLabel={dict.hero.showcase.sketchNote}
                    />
                  </Reveal>
                )
              })}
            </ul>
          </Container>
        </section>
      )}

      {/* Editorial transition (S7): the areas of work as a large typographic band. */}
      <InfiniteMarquee decorative speed={38} className="border-t border-line py-8 sm:py-10" gap="3rem" pauseOnHover={false}>
        {dict.hero.focus.map((item) => (
          <li key={item} className="focus-band-item font-heading text-5xl font-extrabold tracking-[-0.04em] whitespace-nowrap uppercase sm:text-7xl lg:text-8xl">
            {item}
          </li>
        ))}
      </InfiniteMarquee>

      <section aria-labelledby="what-i-build" className="border-y border-line bg-surface/40 py-20 sm:py-28">
        <Container>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeader id="what-i-build" eyebrow={home.build.eyebrow} title={home.build.title} intro={home.build.intro} />
            <TextLink href={localePath(locale, "/expertise")} className="shrink-0">
              {dict.expertise.title}
            </TextLink>
          </div>
          <ul className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
            {home.build.items.map((item, index) => {
              const proofs = (item.projects ?? []).map((slug) => projectBySlug.get(slug)).filter(Boolean)
              const span = buildSpans[index]
              return (
                <Reveal as="li" key={item.title} index={index % 3} className={BENTO_CLASS[span]}>
                  <SpotlightCard className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-ink/80 transition-surface hover:border-white/20 hover:bg-ink">
                    <div className="border-b border-line bg-surface/30 px-6 pt-6 pb-4">
                      <ExpertiseIllustration icon={item.icon} className={`mx-auto ${span >= 3 ? "max-w-[18rem]" : "max-w-[14rem]"}`} />
                    </div>
                    <div className="flex flex-1 flex-col p-6 sm:p-7">
                      <div className="flex h-10 w-10 items-center justify-center rounded-control bg-accent/15 text-accent-light transition-surface group-hover:bg-accent group-hover:text-white">
                        <Icon name={item.icon} />
                      </div>
                      <h3 className="mt-5 font-heading text-lg font-semibold text-white">{item.title}</h3>
                      <p className="mt-2 text-[15px] leading-relaxed text-white/65">{item.text}</p>
                      {proofs.length > 0 && (
                        <p className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-5 text-[13px] text-white/50">
                          <span>{home.build.proofLabel}</span>
                          {proofs.map((project) => (
                            <Link
                              key={project.slug}
                              href={localePath(locale, `/work/${project.slug}`)}
                              data-track="case_study_open"
                              data-track-project={project.slug}
                              data-track-from="capabilities"
                              className="relative z-[2] inline-flex min-h-8 items-center rounded-full border border-white/10 px-2.5 font-medium text-white/75 transition-surface hover:border-accent-light/50 hover:text-white"
                            >
                              {project.title}
                            </Link>
                          ))}
                        </p>
                      )}
                    </div>
                  </SpotlightCard>
                </Reveal>
              )
            })}
          </ul>
        </Container>
      </section>

      {/* Paper tone (R2 tonal shift): the sheet widens as it enters. */}
      <section aria-labelledby="how-i-work" className="tone-paper relative isolate py-20 text-navy sm:py-28">
        <div aria-hidden="true" className="tone-paper-bg absolute inset-0 -z-10" />
        <Container>
          <SectionHeader
            id="how-i-work"
            tone="paper"
            eyebrow={home.method.eyebrow}
            title={home.method.title}
            intro={home.method.intro}
          />
          <MethodTimeline steps={home.method.steps} indexLabel={home.method.indexLabel} />
        </Container>
      </section>

      <section aria-labelledby="idea-to-production" className="border-y border-line bg-surface/40 py-20 sm:py-28">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
          <SectionHeader
            id="idea-to-production"
            eyebrow={home.production.eyebrow}
            title={home.production.title}
            intro={home.production.text}
          />
          <InfraFlow
            title={home.production.diagramTitle}
            serverLabel={home.production.serverLabel}
            layers={home.production.layers}
            simulation={home.production.simulation}
          />
        </Container>
      </section>

      <section aria-labelledby="collaboration" className="py-20 sm:py-28">
        <Container className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
          <SectionHeader
            id="collaboration"
            eyebrow={home.collaboration.eyebrow}
            title={home.collaboration.title}
            intro={home.collaboration.text}
          />
          <Reveal as="ul" stagger className="flex flex-wrap gap-3 lg:justify-end">
            {home.collaboration.partners.map((partner, index) => (
              <li
                key={partner}
                style={{ "--i": index }}
                className="rounded-full border border-white/10 bg-white/[0.02] px-4 py-2 text-sm text-white/80"
              >
                {partner}
              </li>
            ))}
          </Reveal>
        </Container>
      </section>

      <PathCards locale={locale} labels={home.paths} cvUrl={profile.cvUrl} />
    </>
  )
}
