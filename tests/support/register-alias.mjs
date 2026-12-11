/**
 * Résout l'alias `@/` (tsconfig `paths`) pour `node --test`, comme le font
 * Next, tsx et Playwright. Les spécificateurs gardent leur extension explicite.
 *
 * Node 22.18+ : `registerHooks` (synchrone) et suppression native des types.
 * Versions antérieures (Node 20.6+) : hooks asynchrones de alias-hooks.mjs,
 * qui transpilent aussi les sources `.ts` importées par les tests.
 */
import * as nodeModule from "node:module";

const root = new URL("../../", import.meta.url);

if (typeof nodeModule.registerHooks === "function" && process.features?.typescript) {
  nodeModule.registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith("@/")) return nextResolve(new URL(specifier.slice(2), root).href, context);
      return nextResolve(specifier, context);
    },
  });
} else {
  nodeModule.register("./alias-hooks.mjs", import.meta.url);
}
