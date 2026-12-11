import { prisma } from "@/server/db/prisma";
import { localize } from "@/shared/i18n/localize";
import { TRANSLATION_SPECS } from "@/shared/i18n/translatable";

/** Raw profile (admin). */
export async function getProfile() {
  return prisma.profile.findUnique({ where: { id: "profile" } });
}

/** Profile translated for a public locale. */
export async function getLocalizedProfile(locale) {
  return localize(await getProfile(), locale, TRANSLATION_SPECS.profile);
}
