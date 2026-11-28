/**
 * Generates the PS Admin icons into public/admin/icons from the official PS
 * monogram geometry (app/_components/Logo.jsx — read from the source so the
 * icons can never drift from the logo). Run: node scripts/pwa-icons.mjs
 *
 * - icon-*: rounded tile, transparent corners (desktop, "any" purpose).
 * - maskable-*: full bleed; the monogram stays inside the 80 % safe circle.
 * - apple-touch-icon: full bleed and opaque (iOS applies its own mask).
 * - monochrome / badge: white glyph on transparent (alpha only).
 */
import { readFileSync, mkdirSync } from "node:fs"
import path from "node:path"
import sharp from "sharp"

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..")
const out = path.join(root, "public", "admin", "icons")
mkdirSync(out, { recursive: true })

const logo = readFileSync(path.join(root, "app/_components/Logo.jsx"), "utf8")
const P = logo.match(/const P_SHAPE = "([^"]+)"/)?.[1]
const S = logo.match(/const S_SHAPE =\s*"([^"]+)"/)?.[1]
if (!P || !S) throw new Error("Monogram shapes not found in Logo.jsx")

const TILE = "#133a7c"
const TILE_LIGHT = "#1d4f9e"
const NAVY = "#0d1b2a"
const MONO_W = 618
const MONO_H = 768

/** Monogram centred in a size×size box, `ratio` = monogram height / size. */
function monogram(size, ratio, fill = "#ffffff") {
  const h = size * ratio
  const scale = h / MONO_H
  const w = MONO_W * scale
  const x = (size - w) / 2
  const y = (size - h) / 2
  return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(5)})" fill="${fill}"><polygon points="${P}"/><polygon points="${S}"/></g>`
}

const gradient = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${TILE_LIGHT}"/><stop offset="1" stop-color="${TILE}"/></linearGradient></defs>`

const svg = (size, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`

const tile = (size) => svg(size, `${gradient}<rect width="${size}" height="${size}" rx="${size * 0.22}" fill="url(#g)"/>${monogram(size, 0.56)}`)
const bleed = (size, ratio) => svg(size, `${gradient}<rect width="${size}" height="${size}" fill="url(#g)"/>${monogram(size, ratio)}`)
const glyph = (size, ratio) => svg(size, monogram(size, ratio))

/** Shortcut icons: Lucide glyphs (24×24 grid, stroke 2) on the brand tile. */
const LUCIDE = {
  projects: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  messages: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  media: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
}
const shortcut = (size, glyphPaths) =>
  svg(
    size,
    `${gradient}<rect width="${size}" height="${size}" rx="${size * 0.22}" fill="url(#g)"/><g transform="translate(${size * 0.25} ${size * 0.25}) scale(${(size * 0.5) / 24})" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${glyphPaths}</g>`
  )

const jobs = [
  ["icon-192.png", tile(192)],
  ["icon-512.png", tile(512)],
  ["maskable-192.png", bleed(192, 0.46)],
  ["maskable-512.png", bleed(512, 0.46)],
  ["apple-touch-icon.png", bleed(180, 0.52), { flatten: NAVY }],
  ["favicon-32.png", tile(32)],
  ["monochrome-512.png", glyph(512, 0.6)],
  ["badge-96.png", glyph(96, 0.72)],
  ["shortcut-projects.png", shortcut(96, LUCIDE.projects)],
  ["shortcut-messages.png", shortcut(96, LUCIDE.messages)],
  ["shortcut-media.png", shortcut(96, LUCIDE.media)],
]

for (const [name, source, options = {}] of jobs) {
  let image = sharp(Buffer.from(source), { density: 300 })
  if (options.flatten) image = image.flatten({ background: options.flatten })
  const size = Number(source.match(/width="(\d+)"/)[1])
  await image.resize(size, size).png({ compressionLevel: 9 }).toFile(path.join(out, name))
  console.log(`✓ ${name} (${size}×${size})`)
}
