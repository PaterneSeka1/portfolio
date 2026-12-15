/**
 * Appearance of the current request, shared by the layout and the pages
 * (React cache: one decision per request and locale, so the layout attributes
 * and the home composition always agree), with the visitor's "rendu classique"
 * cookie applied on the server: the first render is already right.
 */
import { cache } from "react";
import { cookies } from "next/headers";
import { getPublicAppearance, withClassicPreference } from "./appearance.js";
import { EDITION_CLASSIC, EDITION_COOKIE } from "../domain/boot.js";

export const getRequestAppearance = cache(async (locale) => {
  const view = await getPublicAppearance(locale);
  if (view.theme === "normal") return view;
  const store = await cookies();
  return store.get(EDITION_COOKIE)?.value === EDITION_CLASSIC ? withClassicPreference(view, locale) : view;
});
