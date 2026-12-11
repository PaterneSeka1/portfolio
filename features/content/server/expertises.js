import { prisma } from "@/server/db/prisma";
import { localizeAll } from "@/shared/i18n/localize";
import { TRANSLATION_SPECS } from "@/shared/i18n/translatable";

export async function getExpertises(locale) {
  const expertises = await prisma.expertise.findMany({
    where: { visible: true },
    orderBy: { order: "asc" },
  });
  return locale ? localizeAll(expertises, locale, TRANSLATION_SPECS.expertise) : expertises;
}

export async function getAllExpertises() {
  return prisma.expertise.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }] });
}
