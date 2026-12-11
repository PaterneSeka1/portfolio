/**
 * Guard of the integration tests (audit OPS-02): they mutate the database, so
 * they only run against TEST_DATABASE_URL, a disposable local database that
 * must differ from the DATABASE_URL of .env (development or production).
 * Import this module FIRST: it points DATABASE_URL to the test database
 * before server/db/prisma is loaded.
 */
import { existsSync, readFileSync } from "node:fs"
import { parse } from "dotenv"

const testUrl = process.env.TEST_DATABASE_URL?.trim() ?? ""
const envFile = existsSync(".env") ? parse(readFileSync(".env")) : {}
const configured = envFile.DATABASE_URL?.trim() ?? ""
const local = /@(127\.0\.0\.1|localhost|\[::1\]):/.test(testUrl)

function reason() {
  if (!testUrl) return "TEST_DATABASE_URL absent : base de test jetable requise"
  if (!local) return "TEST_DATABASE_URL doit viser une base locale (127.0.0.1 ou localhost)"
  if (configured && testUrl === configured) return "TEST_DATABASE_URL identique à la DATABASE_URL de .env : refusé"
  if (/prod/i.test(testUrl)) return "TEST_DATABASE_URL ressemble à une base de production : refusé"
  return false
}

export const integrationSkip = reason()

if (!integrationSkip) {
  process.env.DATABASE_URL = testUrl
  // Other settings of .env (never the database) stay available to the tests.
  for (const [key, value] of Object.entries(envFile)) if (key !== "DATABASE_URL" && process.env[key] === undefined) process.env[key] = value
} else {
  console.warn(`[intégration] tests ignorés : ${integrationSkip}`)
}
