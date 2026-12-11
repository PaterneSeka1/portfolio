// Runs every tests/**/*.test.mjs file with the node:test runner.
// Node 20 does not expand glob patterns given to `node --test` (Node 21+ does),
// and shells expand `**` differently: the file list is built here instead.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const testsDir = path.join(root, "tests");

const files = readdirSync(testsDir, { recursive: true })
  .map((entry) => entry.split(path.sep).join("/"))
  .filter((entry) => entry.endsWith(".test.mjs"))
  .sort()
  .map((entry) => `tests/${entry}`);

if (files.length === 0) {
  console.error("Aucun fichier tests/**/*.test.mjs trouvé.");
  process.exit(1);
}

const result = spawnSync(
  process.execPath,
  [
    "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
    "--disable-warning=ExperimentalWarning",
    "--import",
    "./tests/support/register-alias.mjs",
    "--test",
    ...process.argv.slice(2),
    ...files,
  ],
  { cwd: root, stdio: "inherit" },
);

process.exit(result.status ?? 1);
