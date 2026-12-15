import Link from "next/link"
import Hero from "../_components/Hero"
import InfraFlow from "../_components/InfraFlow"
import MethodTimeline from "../_components/MethodTimeline"
import PathCards from "../_components/PathCards"
import ExpertiseIllustration from "../_components/ExpertiseIllustration"
import SpotlightCard from "@/shared/motion/interactions/SpotlightCard"
import VelocityMarquee from "@/shared/motion/text/VelocityMarquee"
import ScrollTextFill from "@/shared/motion/text/ScrollTextFill"
import StackedCards from "@/shared/motion/scenes/StackedCards"
import { BENTO_CLASS, bentoSpans } from "@/shared/ui/bento-layout"
import { FeaturedProject, ProjectStackCard } from "../_components/ProjectCards"
import EditionHero from "../_components/editions/EditionHero"
import EditionFeatured from "../_components/editions/EditionFeatured"
import { getRequestAppearance } from "@/features/appearance/server/request"
import { Container, Icon, Reveal, SectionHeader, TextLink } from "@/shared/ui/primitives"
import { getDictionary } from "@/shared/i18n"
import { localePath } from "@/shared/i18n/config"
import { getLocalizedProfile } from "@/features/profile/server/db"
import { getProjects } from "@/features/projects/server/db"
import { pickShowcaseProjects } from "@/features/projects/domain/presentation"
import { SITE_URL, absoluteUrl, serializeJsonLd } from "@/shared/seo/seo"

export const dynamic = "force-dynamic"

export default async function Home({ params }) {
  const { locale } = await params
  const dict = getDictionary(locale)
  const [profile, projects, appearance] = await Promise.all([getLocalizedProfile(locale), getProjects(locale), getRequestAppearance(locale)])
  const { home } = dict
  // Seasonal edition (same decision as the layout, cookie "rendu classique" applied).
  const edition = appearance.edition

  // The first featured project (admin order) is the spotlight; the next three are the cards.
  const featuredProjects = projects.filter((project) => project.featured)
  const [spotlight, ...selected] = featuredProjects
  // New Year: the selection already shows the next three projects.
  const cards = edition === "chapitre" ? [] : selected.slice(0, 3)
  const showcase = pickShowcaseProjects(projects)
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />

      {edition ? (
        <>
          <EditionHero
            edition={edition}
            year={appearance.editionYear}
            locale={locale}
            profile={profile}
            dict={dict}
            products={showcase.filter((project) => project.slug !== spotlight?.slug)}
          />
          {spotlight && <EditionFeatured edition={edition} project={spotlight} more={selected.slice(0, 3)} locale={locale} dict={dict} />}
        </>
      ) : (
        <>
          <Hero locale={locale} profile={profile} dict={dict} showcase={showcase} />
          {spotlight && <FeaturedProject project={spotlight} locale={locale} dict={dict} />}
        </>
      )}

      {/* V2: the selected projects stack on scroll (R2-13); compact cards, details in the case studies. */}
      {cards.length > 0 && (
        <section aria-labelledby="selected-work" data-tone="surface" className="border-t border-line py-20 sm:py-28">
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
            <StackedCards className="mt-14">
              {cards.map((project, index) => (
                <li key={project.slug} data-stack-item="" style={{ "--i": index }}>
                  <ProjectStackCard
                    project={project}
                    locale={locale}
                    work={dict.work}
                    sketchLabel={dict.hero.showcase.sketchNote}
                    index={index}
                    total={cards.length}
                    cursorLabel={dict.cursor.view}
                  />
                </li>
              ))}
            </StackedCards>
          </Container>
        </section>
      )}

      {/* Editorial transition (S7), V2: two typographic bands driven by the scroll
          velocity and direction — solid one way, outlined the other way. */}
      <div aria-hidden="true" data-tone="deep" className="focus-bands overflow-hidden border-t border-line py-10 sm:py-14">
        <VelocityMarquee decorative speed={70} gap="3rem" pauseOnHover={false} className="focus-band" itemClassName="focus-band-item font-heading text-5xl font-extrabold tracking-[-0.04em] whitespace-nowrap uppercase sm:text-7xl lg:text-8xl">
          {dict.hero.focus.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </VelocityMarquee>
        <VelocityMarquee decorative speed={55} direction={-1} gap="3rem" pauseOnHover={false} className="focus-band mt-2 sm:mt-4" itemClassName="focus-band-outline font-heading text-5xl font-extrabold tracking-[-0.04em] whitespace-nowrap uppercase sm:text-7xl lg:text-8xl">
          {[...dict.hero.focus].reverse().map((item) => (
            <span key={item}>{item}</span>
          ))}
        </VelocityMarquee>
      </div>

      <section aria-labelledby="what-i-build" data-tone="surface" className="border-y border-line bg-surface/40 py-20 sm:py-28">
        <Container>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeader id="what-i-build" eyebrow={home.build.eyebrow} title={home.build.title} />
            <TextLink href={localePath(locale, "/expertise")} className="shrink-0">
              {dict.expertise.title}
            </TextLink>
          </div>
          {/* The intro becomes a statement that fills in with the scroll (V2). */}
          <ScrollTextFill
            text={home.build.intro}
            className="mt-10 max-w-5xl font-heading text-2xl leading-[1.2] font-semibold tracking-[-0.02em] text-white sm:text-4xl lg:text-[2.9rem]"
          />
          <ul className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
            {home.build.items.map((item, index) => {
              const proofs = (item.projects ?? []).map((slug) => projectBySlug.get(slug)).filter(Boolean)
              const span = buildSpans[index]
              return (
                <Reveal as="li" key={item.title} index={index % 3} className={BENTO_CLASS[span]}>
                  <SpotlightCard className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-ink/80 transition-surface hover:border-white/20 hover:bg-ink">
                    <div className="border-b border-line bg-surface/30 px-6 pt-6 pb-4">
                      <ExpertiseIllustration icon={item.icon} className={`mx-auto ${span >= 3 ? "max-w-[18rem]" : "max-w-56"}`} />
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
                              className="relative z-2 inline-flex min-h-8 items-center rounded-full border border-white/10 px-2.5 font-medium text-white/75 transition-surface hover:border-accent-light/50 hover:text-white"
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
      <section aria-labelledby="how-i-work" data-tone="paper" className="tone-paper relative isolate py-20 text-navy sm:py-28">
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

      <section aria-labelledby="idea-to-production" data-tone="deep" className="border-y border-line bg-surface/40 py-20 sm:py-28">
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

      <section aria-labelledby="collaboration" data-tone="ink" className="py-20 sm:py-28">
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
                className="rounded-full border border-white/10 bg-white/2 px-4 py-2 text-sm text-white/80"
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
