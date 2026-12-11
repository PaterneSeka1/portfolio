"use server";

/** Admin actions of Apparence → Événements (validated on the server, admin only). */
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/current-user";
import { prisma } from "../prisma";
import { copySlug, getAppearanceConfig, localToInstant, overrideSchema, parseEventInput, resetAppearanceCache, settingsSchema } from "../../features/appearance/server/appearance.js";

function refresh() {
  resetAppearanceCache();
  revalidatePath("/", "layout");
  revalidatePath("/admin/apparence");
}

const firstError = (errors) => Object.values(errors ?? {})[0] ?? "Formulaire invalide.";

export async function saveAppearanceEventAction(id, input) {
  await requireAdmin();
  const parsed = await parseEventInput(input);
  if (!parsed.ok) return { error: firstError(parsed.errors), fieldErrors: parsed.errors };
  try {
    const saved = id
      ? await prisma.appearanceEvent.update({ where: { id: String(id) }, data: parsed.data, select: { id: true } })
      : await prisma.appearanceEvent.create({ data: parsed.data, select: { id: true } });
    refresh();
    return { success: true, id: saved.id };
  } catch (error) {
    if (error?.code === "P2002") return { error: "Cet identifiant est déjà utilisé par un autre événement.", fieldErrors: { slug: "Identifiant déjà utilisé." } };
    if (error?.code === "P2025") return { error: "Événement introuvable (supprimé entre-temps ?)." };
    throw error;
  }
}

export async function duplicateAppearanceEventAction(id) {
  await requireAdmin();
  const source = await prisma.appearanceEvent.findUnique({ where: { id: String(id) } });
  if (!source) return { error: "Événement introuvable." };
  const copy = await prisma.appearanceEvent.create({
    data: {
      slug: await copySlug(source.slug),
      title: `${source.title} (copie)`.slice(0, 80),
      status: "draft",
      theme: source.theme,
      priority: source.priority,
      rule: source.rule ?? {},
      timezone: source.timezone,
      messageFr: source.messageFr,
      messageEn: source.messageEn,
      options: source.options ?? undefined,
      media: source.media ?? undefined,
      intensity: source.intensity,
      scope: source.scope ?? undefined,
    },
    select: { id: true },
  });
  refresh();
  return { success: true, id: copy.id };
}

export async function setAppearanceEventStatusAction(id, status) {
  await requireAdmin();
  if (!["draft", "active"].includes(status)) return { error: "État invalide." };
  const updated = await prisma.appearanceEvent.updateMany({ where: { id: String(id) }, data: { status } });
  if (!updated.count) return { error: "Événement introuvable." };
  refresh();
  return { success: true };
}

export async function deleteAppearanceEventAction(id) {
  await requireAdmin();
  await prisma.$transaction([
    prisma.appearanceSettings.updateMany({ where: { overrideEventId: String(id) }, data: { overrideEventId: null } }),
    prisma.appearanceEvent.deleteMany({ where: { id: String(id) } }),
  ]);
  refresh();
  return { success: true };
}

export async function saveAppearanceSettingsAction(input) {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Réglages invalides." };
  await prisma.appearanceSettings.upsert({ where: { id: "site" }, update: parsed.data, create: { id: "site", ...parsed.data } });
  refresh();
  return { success: true };
}

/** Manual override (switches the mode to "manual"); expires back to the calendar. */
export async function setAppearanceOverrideAction(input) {
  await requireAdmin();
  const parsed = overrideSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dérogation invalide." };
  const { settings } = await getAppearanceConfig({ fresh: true });
  const until = parsed.data.until ? localToInstant(parsed.data.until, settings.timezone) : null;
  if (until !== null && until <= Date.now()) return { error: "L'expiration doit être dans le futur." };
  const data = { mode: "manual", overrideTheme: parsed.data.theme, overrideEventId: parsed.data.eventId || null, overrideUntil: until === null ? null : new Date(until) };
  await prisma.appearanceSettings.upsert({ where: { id: "site" }, update: data, create: { id: "site", ...data } });
  refresh();
  return { success: true };
}

/** Back to the calendar (mode "auto"), override removed. */
export async function clearAppearanceOverrideAction() {
  await requireAdmin();
  const data = { mode: "auto", overrideTheme: null, overrideEventId: null, overrideUntil: null };
  await prisma.appearanceSettings.upsert({ where: { id: "site" }, update: data, create: { id: "site", ...data } });
  refresh();
  return { success: true };
}
