/**
 * Appearance of the current request, shared by the layout and the pages
 * (React cache: one decision per request and locale, so the layout attributes
 * and the home composition always agree). Visitors cannot set the seasonal
 * edition aside: it always applies while it is active.
 */
import { cache } from "react";
import { getPublicAppearance } from "./appearance.js";

export const getRequestAppearance = cache((locale) => getPublicAppearance(locale));
