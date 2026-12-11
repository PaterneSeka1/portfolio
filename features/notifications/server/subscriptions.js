import { prisma } from "@/server/db/prisma";

/** Devices receiving PS Admin notifications (no endpoint or key sent to the client). */
export async function getPushDevices() {
  const rows = await prisma.pushSubscription.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, label: true, categories: true, createdAt: true, lastSuccessAt: true, lastErrorAt: true, lastError: true, failures: true },
  });
  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
    lastSuccessAt: row.lastSuccessAt?.toISOString() ?? null,
    lastErrorAt: row.lastErrorAt?.toISOString() ?? null,
  }));
}
