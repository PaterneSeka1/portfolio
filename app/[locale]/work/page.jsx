import { ArchiveProjectItem, ProjectGallerySlide } from "../../_components/ProjectCards"
import HorizontalGallery from "@/shared/motion/scenes/HorizontalGallery"
import { Container, Reveal, SectionHeader } from "@/shared/ui/primitives"
import { getDictionary } from "@/shared/i18n"
import { getProjects } from "@/features/projects/server/db"
import HoverImagePreview from "@/shared/motion/interactions/HoverImagePreview"
import { buildMetadata } from "@/shared/seo/seo"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }) {
  const { locale } = await params
  const { work } = getDictionary(locale)
  return buildMetadata({ locale, path: "/work", title: work.metaTitle, description: work.metaDescription })
}

export default async function WorkPage({ params }) {
  const { locale } = await params
  const dict = getDictionary(locale)
  const { work } = dict
  const projects = await getProjects(locale)
  const featured = projects.filter((project) => project.featured)
  const others = projects.filter((project) => !project.featured)

  return (
    <>
      {/* edition-page-head: a quiet echo of the seasonal edition (light, arch or year), never over the text. */}
      <div className="edition-page-head">
        <Container className="pt-14 pb-6 sm:pt-20">
          <SectionHeader as="h1" size="display" trigger="load" title={work.title} intro={work.intro} />
        </Container>
      </div>

      {projects.length === 0 && (
        <Container className="py-12">
          <p className="text-white/60">{work.empty}</p>
        </Container>
      )}

      {/* V2: featured projects in a horizontal gallery driven by the scroll
          (pinned on wide screens, native swipe / scroll-snap elsewhere). */}
      {featured.length > 0 && (
        <HorizontalGallery
          label={work.featuredTitle}
          className="work-gallery py-10 sm:py-14"
          trackClassName="px-4 sm:px-6 lg:px-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]"
          header={
            <Container className="mb-8 flex items-end justify-between gap-6">
              <h2 className="text-xs font-semibold tracking-[0.18em] text-accent-light uppercase">{work.featuredTitle}</h2>
              <span aria-hidden="true" className="gallery-progress relative hidden h-px w-40 overflow-hidden bg-white/15 lg:block">
                <span className="absolute inset-0 origin-left bg-accent-light" />
              </span>
            </Container>
          }
        >
          {featured.map((project, index) => (
            <ProjectGallerySlide
              key={project.slug}
              project={project}
              locale={locale}
              work={work}
              sketchLabel={dict.hero.showcase.sketchNote}
              index={index}
              total={featured.length}
              cursorLabel={dict.cursor.view}
            />
          ))}
        </HorizontalGallery>
      )}

      {others.length > 0 && (
        <section aria-labelledby="other-projects" className="py-10 sm:py-14">
          <Container>
            <Reveal className="mb-8">
              <h2 id="other-projects" className="font-heading text-2xl font-bold text-white">
                {work.otherTitle}
              </h2>
              <p className="mt-2 text-white/60">{work.otherIntro}</p>
            </Reveal>
            <HoverImagePreview>
              <Reveal as="ul" stagger>
                {others.map((project, index) => (
                  <ArchiveProjectItem key={project.slug} project={project} locale={locale} work={work} index={index} />
                ))}
              </Reveal>
            </HoverImagePreview>
          </Container>
        </section>
      )}

    </>
  )
}
