"use server";

import { requireAdmin } from "../auth/current-user";
import { translateSegments, translationProvider } from "../../features/ai/server/translation.js";

/** Provider shown to the admin before anything is sent. */
export async function translationProviderAction() {
  await requireAdmin();
  const { id, configured, label } = translationProvider();
  return { id, configured, label };
}

/** Translates only the texts the admin selected, with the configured provider. */
export async function translateFieldsAction(segments) {
  await requireAdmin();
  try {
    return { success: true, translations: await translateSegments(segments) };
  } catch (error) {
    return { error: error?.message ?? "Traduction impossible : traduisez à la main." };
  }
}
