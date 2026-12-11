import { prisma } from "@/server/db/prisma";
import { localizeAll } from "@/shared/i18n/localize";
import { TRANSLATION_SPECS } from "@/shared/i18n/translatable";

export async function getExperiences(locale) {
  const experiences = await prisma.experience.findMany({
    where: { published: true },
    orderBy: { order: "asc" },
  });
  return locale ? localizeAll(experiences, locale, TRANSLATION_SPECS.experience) : experiences;
}

export async function getAllExperiences() {
  return prisma.experience.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }] });
}
