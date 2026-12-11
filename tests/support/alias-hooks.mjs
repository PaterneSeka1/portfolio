/**
 * Hooks de chargement asynchrones (`module.register`, Node 20.6+) pour les
 * versions de Node sans `registerHooks` ni suppression native des types :
 * - alias `@/` résolu depuis la racine du dépôt ;
 * - sources `.ts`/`.mts` transpilées par TypeScript (types retirés, rien d'autre),
 *   comme le ferait Node 22.18+ nativement.
 */
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const root = new URL("../../", import.meta.url);
const require = createRequire(import.meta.url);
let ts;

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) return nextResolve(new URL(specifier.slice(2), root).href, context);
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (!url.startsWith("file:") || !/\.m?ts$/.test(url)) return nextLoad(url, context);
  ts ??= require("typescript");
  const source = await readFile(new URL(url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: url,
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      verbatimModuleSyntax: true,
      inlineSourceMap: true,
    },
  });
  return { format: "module", source: outputText, shortCircuit: true };
}
