import { prisma } from "@/server/db/prisma";

export async function getSiteSettings() {
  return prisma.siteSettings.findUnique({ where: { id: "site" } });
}
