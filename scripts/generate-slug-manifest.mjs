/**
 * generate-slug-manifest.mjs — snapshot which product photos have unusual URLs
 *
 * Writes generated/product-image-overrides.ts. src/main.tsx starts a
 * direct-landing product's photo download at t=0, before the data query
 * returns, by guessing <bucket>/<slug>.webp. That guess is right for almost
 * every product; this file lists only the exceptions (photo stored under a
 * different name, or no photo at all) so the guess never costs a wasted
 * download on the LCP path. Staleness is harmless: an unlisted mismatch just
 * wastes one request, then the real photo loads normally. That is why a failure
 * here degrades to an empty list instead of failing the build.
 *
 * It used to write a list of valid slugs too, for a middleware that answered 404
 * to invented product URLs. api/page.ts does that now, from the database.
 *
 * READ-ONLY against the database. The only thing it writes is the .ts manifest.
 *
 * Run:  node scripts/generate-slug-manifest.mjs
 *       (also runs automatically as part of `npm run build`)
 *
 * Credentials: the publishable key is enough — products are publicly readable.
 * On Vercel these arrive as real environment variables; locally they come from
 * .env, which is optional here.
 */

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const OUT_DIR = path.join(ROOT, "generated")
const IMAGE_OUT_PATH = path.join(OUT_DIR, "product-image-overrides.ts")
/** Must match the guess in src/main.tsx. */
const IMAGE_BUCKET_PATH = "/storage/v1/object/public/product-images/"

// ---------------------------------------------------------------------------
// env — .env is optional; Vercel supplies these as real env vars
// ---------------------------------------------------------------------------
function loadEnv() {
  const file = path.join(ROOT, ".env")
  const env = {}
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      if (!line.trim() || line.trimStart().startsWith("#")) continue
      const i = line.indexOf("=")
      if (i === -1) continue
      env[line.slice(0, i).trim()] = line.slice(i + 1).trim()
    }
  }
  return { ...env, ...process.env }
}

/** @param {Record<string, string | null>} overrides slug → real photo URL, or null for no photo */
function writeImageOverrides(overrides) {
  const entries = Object.entries(overrides)
  const body = entries.length
    ? `\n${entries.map(([slug, url]) => `  ${JSON.stringify(slug)}: ${JSON.stringify(url)},`).join("\n")}\n`
    : ""
  const contents = `// GENERATED FILE — do not edit by hand.
// Produced by scripts/generate-slug-manifest.mjs, which runs during \`npm run build\`.
//
// Products whose photo is NOT at <product-images bucket>/<slug>.webp, mapped to
// the real URL, or to null when the product has no photo. src/main.tsx uses
// this to pre-warm the right image on a direct landing. A missing entry only
// means the default guess is used.

export const PRODUCT_IMAGE_OVERRIDES: Readonly<Record<string, string | null>> = {${body}}
`
  fs.mkdirSync(OUT_DIR, { recursive: true })
  fs.writeFileSync(IMAGE_OUT_PATH, contents, "utf8")
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------
async function main() {
  const env = loadEnv()
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    console.warn(
      "⚠ generate-slug-manifest: Supabase credentials unavailable — writing an empty manifest. The build continues.",
    )
    writeImageOverrides({})
    return
  }

  /** @type {Record<string, string | null>} */
  const imageOverrides = {}
  try {
    const res = await fetch(
      `${url}/rest/v1/products?select=slug,image_url&is_active=eq.true&order=slug.asc`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } },
    )
    if (!res.ok) throw new Error(`PostgREST responded ${res.status} ${res.statusText}`)
    const rows = await res.json()
    for (const r of rows) {
      if (!r.slug) continue
      const guess = `${url}${IMAGE_BUCKET_PATH}${r.slug}.webp`
      if (r.image_url !== guess) imageOverrides[r.slug] = r.image_url ?? null
    }
  } catch (err) {
    console.warn(
      `⚠ generate-slug-manifest: could not read products (${err.message}) — writing an empty manifest. The build continues.`,
    )
    writeImageOverrides({})
    return
  }

  writeImageOverrides(imageOverrides)
  console.log(
    `✓ generate-slug-manifest: wrote ${Object.keys(imageOverrides).length} image overrides to generated/product-image-overrides.ts`,
  )
}

main()
