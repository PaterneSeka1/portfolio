import { prisma } from "../prisma";
import { localize } from "../i18n/localize";
import { imageUrl } from "../media-access";
import { withPendingRevision } from "../project-editorial";

/**
 * Public projection: only the fields the public pages need. Internal data
 * (pending revision, GitHub metadata, review flags, disclosure dates) is never
 * selected, so it can never leak into a page, an API response or metadata.
 */
const PUBLIC_SELECT = {
  id: true,
  slug: true,
  title: true,
  category: true,
  visibility: true,
  summary: true,
  technologies: true,
  publicUrl: true,
  githubUrl: true,
  ctaLabel: true,
  ctaHref: true,
  featured: true,
  order: true,
  status: true,
  seoTitle: true,
  seoDescription: true,
  caseStudy: true,
  en: true,
  contexts: true,
  participation: true,
  periodStart: true,
  periodEnd: true,
  organization: true,
  showOrganization: true,
  showScreenshots: true,
  heroRank: true,
  createdAt: true,
  updatedAt: true,
  images: {
    orderBy: { order: "asc" },
    select: { id: true, url: true, alt: true, order: true, caption: true, device: true, private: true, width: true, height: true },
  },
};

/** Preview also needs the pending revision (admin only). */
const PREVIEW_SELECT = { ...PUBLIC_SELECT, pendingRevision: true };

/**
 * Applies the presentation rules: hidden screenshots, organisation name only
 * when allowed, private screenshots through the media route.
 */
export function toPublicProject(project, { preview = false } = {}) {
  const { images = [], organization, showOrganization, showScreenshots, ...rest } = project;
  delete rest.pendingRevision;
  return {
    ...rest,
    organization: showOrganization ? organization : null,
    images:
      showScreenshots === false && !preview
        ? []
        : images.map(({ private: isPrivate, ...image }) => ({ ...image, url: imageUrl({ ...image, private: isPrivate }, { preview }) })),
  };
}

function toProjectView(project, locale, options) {
  if (!project) return null;
  const visible = toPublicProject(options?.preview ? withPendingRevision(project) : project, options);
  const localized = locale ? localize(visible, locale) : visible;
  const { ctaLabel, ctaHref, images, ...rest } = localized;
  return {
    ...rest,
    caseStudy: rest.caseStudy ?? {},
    cta: { label: ctaLabel, href: ctaHref },
    images,
  };
}

const PUBLIC = { status: "published" };

export async function getProjects(locale) {
  const projects = await prisma.project.findMany({
    where: PUBLIC,
    orderBy: { order: "asc" },
    select: PUBLIC_SELECT,
  });
  return projects.map((project) => toProjectView(project, locale));
}

/** Public lookup; `preview: true` (admin only) also returns drafts, archived projects and pending edits. */
export async function getProjectBySlug(slug, locale, { preview = false } = {}) {
  const project = await prisma.project.findFirst({
    where: preview ? { slug } : { slug, ...PUBLIC },
    select: preview ? PREVIEW_SELECT : PUBLIC_SELECT,
  });
  return toProjectView(project, locale, { preview });
}

/** Publication status of a slug (null when it does not exist), without loading the project. */
export async function getProjectStatus(slug) {
  const project = await prisma.project.findUnique({ where: { slug }, select: { status: true } });
  return project?.status ?? null;
}

export async function getAllProjectSlugs() {
  const projects = await prisma.project.findMany({
    where: PUBLIC,
    select: { slug: true, updatedAt: true },
  });
  return projects;
}

export async function getAllProjectsAdmin() {
  return prisma.project.findMany({
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      category: true,
      visibility: true,
      status: true,
      featured: true,
      heroRank: true,
      order: true,
      updatedAt: true,
      caseStudy: true,
      en: true,
      technologies: true,
      contexts: true,
      participation: true,
      organization: true,
      origin: true,
      revision: true,
      reviewReason: true,
      pendingRevisionAt: true,
      disclosureConfirmedAt: true,
      _count: { select: { images: true } },
      images: { orderBy: { order: "asc" }, take: 1, select: { id: true, url: true, private: true, alt: true } },
      repositories: {
        select: {
          isPrimary: true,
          repository: { select: { fullName: true, ownerLogin: true, isPrivate: true, discovery: { select: { changes: true } } } },
        },
      },
    },
  });
}

export async function getProjectAdmin(id) {
  return prisma.project.findUnique({
    where: { id },
    include: {
      images: { orderBy: { order: "asc" } },
      repositories: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        include: {
          repository: {
            include: {
              discovery: { select: { id: true, changes: true, dismissedFields: true, qualification: true, reasons: true } },
              contributions: { select: { kind: true, count: true, firstAt: true, lastAt: true } },
            },
          },
        },
      },
    },
  });
}
