import { prisma } from "@/server/db/prisma";
import { imageUrl } from "./access";

export async function getAllMedia() {
  return prisma.media.findMany({ orderBy: { createdAt: "desc" } });
}

/**
 * Project screenshots, managed from each project but listed in the media library.
 * Private screenshots get a signed preview URL: their storage reference never reaches the browser.
 */
export async function getProjectImages() {
  const images = await prisma.projectImage.findMany({
    orderBy: [{ project: { order: "asc" } }, { order: "asc" }],
    select: { id: true, url: true, private: true, alt: true, order: true, project: { select: { id: true, title: true } } },
  });
  return images.map(({ private: isPrivate, ...image }) => ({ ...image, private: isPrivate, url: imageUrl({ ...image, private: isPrivate }, { preview: true }) }));
}
