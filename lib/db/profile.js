import { prisma } from "../prisma";
import { localize } from "../i18n/localize";
import { TRANSLATION_SPECS } from "../i18n/translatable";

/** Raw profile (admin). */
export async function getProfile() {
  return prisma.profile.findUnique({ where: { id: "profile" } });
}

/** Profile translated for a public locale. */
export async function getLocalizedProfile(locale) {
  return localize(await getProfile(), locale, TRANSLATION_SPECS.profile);
}
