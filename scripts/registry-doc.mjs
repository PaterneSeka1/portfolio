// Generates docs/motion/V2_REGISTRY.md from the registry (single source of truth).
// Usage: node scripts/registry-doc.mjs
import { writeFileSync } from "node:fs"
import { motionRegistry, registryByCategory } from "../app/_components/motion/registry/motion.registry.ts"

const esc = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ")
const lines = [
  "# V2 — Registre des animations (Paterne Motion Kit)",
  "",
  "Généré par `node scripts/registry-doc.mjs` à partir de `app/_components/motion/registry/motion.registry.ts` (source unique : ne pas éditer ce fichier à la main).",
  "Chaque entrée est démontrée dans le Motion Lab (`/motion-lab#<id>`, développement ou administrateur avec `MOTION_LAB=1`).",
  "",
  `Total : **${motionRegistry.length} entrées** (${motionRegistry.filter((e) => e.since === "v2").length} nouvelles en V2).`,
  "",
  "| Id | Nom | Rendu | Dépendances optionnelles | Mobile | Mouvement réduit | Profils | Source |",
  "| --- | --- | --- | --- | --- | --- | --- | --- |",
]
for (const { category, entries } of registryByCategory()) {
  lines.push(`| **${category}** | | | | | | | |`)
  for (const e of entries) {
    lines.push(`| \`${e.id}\` | ${esc(e.name)}${e.since === "v2" ? " (V2)" : ""} | ${e.compatibility.rendering} | ${esc(e.dependencies.optional.join(", ") || "—")} | ${esc(e.compatibility.mobile)} | ${esc(e.compatibility.reducedMotion)} | ${e.profiles.join(", ")} | ${esc(e.inspiration.join(", "))} |`)
  }
}
lines.push("", "## Fichiers et licences par entrée", "")
for (const e of motionRegistry) {
  lines.push(`### \`${e.id}\` — ${esc(e.name)}`, "", esc(e.description), "")
  lines.push(`- Fichiers : ${e.files.map((f) => `\`${f}\``).join(", ")}${e.styles.length ? ` ; styles : ${e.styles.map((f) => `\`${f}\``).join(", ")}` : ""}`)
  if (e.companions.length) lines.push(`- À monter aussi : ${e.companions.join(", ")}`)
  lines.push(`- Dépendances : obligatoires ${e.dependencies.required.join(", ") || "aucune (React)"} ; optionnelles ${e.dependencies.optional.join(", ") || "aucune"}`)
  lines.push(`- Licences : ${e.licenses.map((l) => `${l.name} (${l.license})`).join(", ")}`)
  if (e.props.length) lines.push(`- Props : ${e.props.map((p) => `\`${p.name}\`${p.default !== undefined ? ` = ${esc(p.default)}` : ""}`).join(", ")}`)
  if (e.constraints.length) lines.push(`- Contraintes : ${e.constraints.map(esc).join(" ; ")}`)
  lines.push("")
}
writeFileSync(new URL("../docs/motion/V2_REGISTRY.md", import.meta.url), lines.join("\n"))
console.log(`${motionRegistry.length} entries written`)
