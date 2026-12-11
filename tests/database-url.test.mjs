import { test } from "node:test"
import assert from "node:assert/strict"
import { withExplicitSslMode } from "@/server/db/database-url.js"

const base = "postgresql://user:p%40ss@host.example:5432/db"

test("sslmode implicite (prefer, require, verify-ca) rendu explicite en verify-full", () => {
  for (const mode of ["prefer", "require", "verify-ca"]) {
    const out = new URL(withExplicitSslMode(`${base}?channel_binding=require&sslmode=${mode}`))
    assert.equal(out.searchParams.get("sslmode"), "verify-full")
    assert.equal(out.searchParams.get("channel_binding"), "require")
    assert.equal(out.password, "p%40ss")
  }
})

test("URL sans sslmode, déjà explicite ou en mode libpq laissée intacte", () => {
  for (const url of [
    base,
    `${base}?sslmode=disable`,
    `${base}?sslmode=verify-full`,
    `${base}?uselibpqcompat=true&sslmode=require`,
  ]) {
    assert.equal(withExplicitSslMode(url), url)
  }
  assert.equal(withExplicitSslMode(undefined), undefined)
  assert.equal(withExplicitSslMode("pas une url"), "pas une url")
})
