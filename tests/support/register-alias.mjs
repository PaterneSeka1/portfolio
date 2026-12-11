/**
 * Résout l'alias `@/` (tsconfig `paths`) pour `node --test`, comme le font
 * Next, tsx et Playwright. Les spécificateurs gardent leur extension explicite.
 */
import { registerHooks } from "node:module";

const root = new URL("../../", import.meta.url);

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) return nextResolve(new URL(specifier.slice(2), root).href, context);
    return nextResolve(specifier, context);
  },
});
