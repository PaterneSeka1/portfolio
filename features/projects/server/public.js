import { imageUrl } from "@/features/media/server/access.js";

/**
 * Applies the presentation rules: hidden screenshots, organisation name only
 * when allowed, private screenshots through the media route.
 */
export function toPublicProject(project, { preview = false } = {}) {
  const { images = [], organization, showOrganization, showScreenshots, ...rest } = project;
  delete rest.pendingRevision;
  delete rest.pendingImages;
  return {
    ...rest,
    organization: showOrganization ? organization : null,
    images:
      showScreenshots === false && !preview
        ? []
        : images.map(({ private: isPrivate, ...image }) => ({ ...image, url: imageUrl({ ...image, private: isPrivate }, { preview }) })),
  };
}

