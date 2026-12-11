/**
 * Main stack detection from a few manifest files. Files are parsed as data:
 * nothing is executed, and only an allow-list of file names is ever fetched
 * (never .env, keys or credentials). Only structuring technologies are kept,
 * not the full dependency list.
 */

/** Files read at the repository root, in priority order. Nothing else is fetched. */
export const MANIFEST_FILES = [
  "package.json",
  "pnpm-workspace.yaml",
  "requirements.txt",
  "pyproject.toml",
  "composer.json",
  "Cargo.toml",
  "go.mod",
  "pubspec.yaml",
  "Gemfile",
  "pom.xml",
  "build.gradle",
  "Dockerfile",
  "docker-compose.yml",
  "compose.yaml",
  "prisma/schema.prisma",
  "vercel.json",
  "app.json",
];

const ALLOWED = new Set(MANIFEST_FILES);
const FORBIDDEN = /(^|\/)(\.env|\.npmrc|\.pypirc|id_rsa|.*\.pem|.*\.key|credentials|secrets?)(\.|$)/i;

/** Guard used before any content request. */
export function isAllowedManifest(path) {
  return ALLOWED.has(path) && !FORBIDDEN.test(path);
}

/** npm package -> displayed technology, with its layer. Order = display priority. */
const NPM = [
  ["next", "Next.js", "frontend"],
  ["nuxt", "Nuxt", "frontend"],
  ["@remix-run/react", "Remix", "frontend"],
  ["@sveltejs/kit", "SvelteKit", "frontend"],
  ["astro", "Astro", "frontend"],
  ["@angular/core", "Angular", "frontend"],
  ["vue", "Vue.js", "frontend"],
  ["svelte", "Svelte", "frontend"],
  ["expo", "Expo", "mobile"],
  ["react-native", "React Native", "mobile"],
  ["react", "React", "frontend"],
  ["@nestjs/core", "NestJS", "backend"],
  ["express", "Express", "backend"],
  ["fastify", "Fastify", "backend"],
  ["hono", "Hono", "backend"],
  ["socket.io", "Socket.IO", "backend"],
  ["electron", "Electron", "desktop"],
  ["prisma", "Prisma", "orm"],
  ["@prisma/client", "Prisma", "orm"],
  ["typeorm", "TypeORM", "orm"],
  ["drizzle-orm", "Drizzle", "orm"],
  ["mongoose", "MongoDB", "database"],
  ["mongodb", "MongoDB", "database"],
  ["pg", "PostgreSQL", "database"],
  ["mysql2", "MySQL", "database"],
  ["redis", "Redis", "database"],
  ["ioredis", "Redis", "database"],
  ["bullmq", "BullMQ", "backend"],
  ["@supabase/supabase-js", "Supabase", "database"],
  ["firebase", "Firebase", "backend"],
  ["graphql", "GraphQL", "backend"],
  ["tailwindcss", "Tailwind CSS", "frontend"],
  ["three", "Three.js", "frontend"],
  ["openai", "OpenAI API", "ai"],
  ["@anthropic-ai/sdk", "Claude API", "ai"],
  ["langchain", "LangChain", "ai"],
  ["@langchain/core", "LangChain", "ai"],
  ["typescript", "TypeScript", "language"],
];

const PYTHON = [
  ["django", "Django", "backend"],
  ["fastapi", "FastAPI", "backend"],
  ["flask", "Flask", "backend"],
  ["sqlalchemy", "SQLAlchemy", "orm"],
  ["psycopg", "PostgreSQL", "database"],
  ["psycopg2", "PostgreSQL", "database"],
  ["psycopg2-binary", "PostgreSQL", "database"],
  ["pymongo", "MongoDB", "database"],
  ["celery", "Celery", "backend"],
  ["pandas", "pandas", "data"],
  ["scikit-learn", "scikit-learn", "ai"],
  ["torch", "PyTorch", "ai"],
  ["tensorflow", "TensorFlow", "ai"],
  ["openai", "OpenAI API", "ai"],
  ["anthropic", "Claude API", "ai"],
  ["langchain", "LangChain", "ai"],
  ["streamlit", "Streamlit", "frontend"],
];

const COMPOSER = [
  ["laravel/framework", "Laravel", "backend"],
  ["symfony/framework-bundle", "Symfony", "backend"],
  ["doctrine/orm", "Doctrine", "orm"],
];

const GO = [
  ["github.com/gin-gonic/gin", "Gin", "backend"],
  ["github.com/gofiber/fiber", "Fiber", "backend"],
  ["github.com/labstack/echo", "Echo", "backend"],
  ["gorm.io/gorm", "GORM", "orm"],
];

const CARGO = [
  ["actix-web", "Actix Web", "backend"],
  ["axum", "Axum", "backend"],
  ["tokio", "Tokio", "backend"],
  ["tauri", "Tauri", "desktop"],
];

const IMAGES = [
  [/postgres/i, "PostgreSQL", "database"],
  [/mysql|mariadb/i, "MySQL", "database"],
  [/mongo/i, "MongoDB", "database"],
  [/redis/i, "Redis", "database"],
  [/nginx/i, "Nginx", "deploy"],
];

const LANGUAGE_NAMES = {
  TypeScript: "TypeScript",
  JavaScript: "JavaScript",
  Python: "Python",
  PHP: "PHP",
  Go: "Go",
  Rust: "Rust",
  Dart: "Dart",
  Java: "Java",
  Kotlin: "Kotlin",
  Swift: "Swift",
  "C#": "C#",
  Ruby: "Ruby",
};

function safeJson(text) {
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

function addMatches(found, names, table) {
  const lower = new Set([...names].map((name) => String(name).toLowerCase()));
  for (const [dependency, label, layer] of table) {
    if (lower.has(dependency.toLowerCase())) found.push({ label, layer });
  }
}

function pythonNames(text) {
  return String(text)
    .split("\n")
    .map((line) => line.replace(/#.*/, "").trim())
    .filter(Boolean)
    .map((line) => line.split(/[<>=!~;\[\s]/)[0].replace(/^["']/, ""))
    .filter(Boolean);
}

/**
 * @param {Record<string,string>} files  path -> content (only allowed manifests)
 * @param {{ languages?: Record<string, number>, primaryLanguage?: string|null }} [meta]
 * @returns {{ stack: string[], layers: Record<string,string[]> }}
 */
export function detectStack(files, { languages = null, primaryLanguage = null } = {}) {
  const found = [];
  const pkg = files["package.json"] ? safeJson(files["package.json"]) : null;
  if (pkg) {
    const names = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})]);
    addMatches(found, names, NPM);
  }
  if (files["requirements.txt"]) addMatches(found, pythonNames(files["requirements.txt"]), PYTHON);
  if (files["pyproject.toml"]) {
    const names = [...files["pyproject.toml"].matchAll(/^\s*["']?([A-Za-z0-9_.-]+)\s*(?:[<>=~^!]|=\s*["{])/gm)].map((m) => m[1]);
    addMatches(found, names, PYTHON);
    found.push({ label: "Python", layer: "language" });
  }
  if (files["composer.json"]) {
    const composer = safeJson(files["composer.json"]);
    if (composer) addMatches(found, Object.keys(composer.require ?? {}), COMPOSER);
    found.push({ label: "PHP", layer: "language" });
  }
  if (files["go.mod"]) {
    const names = [...files["go.mod"].matchAll(/^\s*([\w./-]+)\s+v[\d.]/gm)].map((m) => m[1].replace(/\/v\d+$/, ""));
    addMatches(found, names, GO);
    found.push({ label: "Go", layer: "language" });
  }
  if (files["Cargo.toml"]) {
    const names = [...files["Cargo.toml"].matchAll(/^\s*([\w-]+)\s*=/gm)].map((m) => m[1]);
    addMatches(found, names, CARGO);
    found.push({ label: "Rust", layer: "language" });
  }
  if (files["pubspec.yaml"]) found.push({ label: "Flutter", layer: "mobile" }, { label: "Dart", layer: "language" });
  if (files["Gemfile"] && /\brails\b/.test(files["Gemfile"])) found.push({ label: "Ruby on Rails", layer: "backend" });
  if (files["pom.xml"] && /spring-boot/.test(files["pom.xml"])) found.push({ label: "Spring Boot", layer: "backend" });
  if (files["build.gradle"] && /spring-boot/.test(files["build.gradle"])) found.push({ label: "Spring Boot", layer: "backend" });
  if (files["prisma/schema.prisma"]) {
    found.push({ label: "Prisma", layer: "orm" });
    const provider = files["prisma/schema.prisma"].match(/provider\s*=\s*"(postgresql|mysql|mongodb|sqlite|sqlserver)"/);
    const map = { postgresql: "PostgreSQL", mysql: "MySQL", mongodb: "MongoDB", sqlite: "SQLite", sqlserver: "SQL Server" };
    if (provider) found.push({ label: map[provider[1]], layer: "database" });
  }
  const compose = files["docker-compose.yml"] ?? files["compose.yaml"];
  if (files["Dockerfile"] || compose) found.push({ label: "Docker", layer: "deploy" });
  if (compose) {
    for (const [pattern, label, layer] of IMAGES) if (pattern.test(compose)) found.push({ label, layer });
  }
  if (files["vercel.json"]) found.push({ label: "Vercel", layer: "deploy" });

  // Main language when no manifest tells it.
  const mainLanguage = primaryLanguage ?? (languages ? Object.entries(languages).sort((a, b) => b[1] - a[1])[0]?.[0] : null);
  if (mainLanguage && LANGUAGE_NAMES[mainLanguage]) found.push({ label: LANGUAGE_NAMES[mainLanguage], layer: "language" });

  // React is implied by Next.js / React Native: do not list it twice. JavaScript is implied by TypeScript.
  const labels = new Set(found.map((item) => item.label));
  const drop = new Set();
  if (labels.has("Next.js") || labels.has("React Native") || labels.has("Remix")) drop.add("React");
  if (labels.has("Nuxt")) drop.add("Vue.js");
  if (labels.has("SvelteKit")) drop.add("Svelte");
  if (labels.has("TypeScript")) drop.add("JavaScript");

  const layers = {};
  const stack = [];
  const ORDER = ["frontend", "mobile", "desktop", "backend", "ai", "orm", "database", "data", "language", "deploy"];
  for (const layer of ORDER) {
    for (const item of found) {
      if (item.layer !== layer || drop.has(item.label) || stack.includes(item.label)) continue;
      stack.push(item.label);
      (layers[layer] ??= []).push(item.label);
    }
  }
  // A portfolio card needs the main stack, not every dependency.
  return { stack: stack.slice(0, 8), layers };
}
