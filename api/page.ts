import { readFileSync } from "node:fs"
import type { IncomingMessage, ServerResponse } from "node:http"
import path from "node:path"

import { renderCatalogPage, renderProductPage } from "../server/pageHtml.js"
import {
  CATEGORIES_QUERY,
  PRODUCTS_QUERY,
  SLUG_PATTERN,
  detailFromCatalog,
  productDetailQuery,
  toCatalog,
  toProductDetail,
  type Catalog,
  type ProductDetail,
  type RawCategoryRow,
  type RawProductDetailRow,
  type RawProductRow,
} from "../src/lib/catalogModel.js"

/**
 * First HTML for /producto/:slug and /catalogo (routed here by vercel.json).
 *
 * WHY THIS EXISTS. Both routes used to answer with the same blank index.html,
 * and the content arrived only after the browser ran React and then queried
 * Supabase. Googlebot often got through the first step and not the second: in
 * December 2026, 21 products were out of the index, most as "Soft 404" WITH the
 * right canonical, meaning React had run but no product had appeared.
 *
 * Everyone gets the same response: visitors, search engines and link-preview
 * bots. Don't branch on user agent; different content for Googlebot is cloaking.
 *
 * FAILURE POLICY. If Supabase can't answer, serve the plain app shell with 200
 * and don't cache it. React then runs its own fetch and shows its own error
 * state. An outage must never turn real products into 404s.
 */

/**
 * The page with no content of its own, written by scripts/prerender.mjs (index.html
 * is the home page). Bundled with this function via includeFiles in vercel.json.
 */
const SHELL_PATH = path.join(process.cwd(), "dist", "app.html")
const SUPABASE_TIMEOUT_MS = 4000

/**
 * Edits in Supabase show up in the first HTML within about an hour at most:
 * fresh for 5 minutes, then served once more while a new copy is built.
 */
const CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=3600"

let shellCache: string | undefined
function loadShell(): string {
  shellCache ??= readFileSync(SHELL_PATH, "utf8")
  return shellCache
}

async function query<T>(table: string, search: string): Promise<T[]> {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new Error("Supabase credentials unconfigured")

  const res = await fetch(`${url}/rest/v1/${table}?${search}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(SUPABASE_TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`${table} query answered ${res.status}`)
  return (await res.json()) as T[]
}

async function loadCatalog(): Promise<Catalog> {
  const [categories, products] = await Promise.all([
    query<RawCategoryRow>("categories", CATEGORIES_QUERY),
    query<RawProductRow>("products", PRODUCTS_QUERY),
  ])
  return toCatalog(categories, products)
}

/** null means the database answered and there is no such active product. */
async function loadProduct(slug: string): Promise<ProductDetail | null> {
  if (!SLUG_PATTERN.test(slug)) return null
  const [row] = await query<RawProductDetailRow>("products", productDetailQuery(slug))
  if (!row) return null
  return toProductDetail(row) ?? detailFromCatalog(await loadCatalog(), slug)
}

function send(res: ServerResponse, status: number, html: string, headers: Record<string, string>) {
  res.statusCode = status
  res.setHeader("Content-Type", "text/html; charset=utf-8")
  for (const [name, value] of Object.entries(headers)) res.setHeader(name, value)
  res.end(html)
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const params = new URL(req.url ?? "/", "https://labmaremi.com").searchParams
  const shell = loadShell()

  try {
    if (params.get("__view") === "producto") {
      const detail = await loadProduct(params.get("__slug") ?? "")
      if (!detail) {
        // Same app as everyone gets (React shows "Producto no encontrado"),
        // with an honest status so Google doesn't file it as a soft 404.
        send(res, 404, shell, { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" })
        return
      }
      send(res, 200, renderProductPage(shell, detail), { "Cache-Control": CACHE_CONTROL })
      return
    }

    // `?categoria=a,b` is a filter view and an unknown slug is nothing: both
    // render as the whole catalog, with /catalogo as their canonical.
    const catalog = await loadCatalog()
    const category = catalog.categories.find((c) => c.id === params.get("categoria")) ?? null
    send(res, 200, renderCatalogPage(shell, catalog, category), { "Cache-Control": CACHE_CONTROL })
  } catch (error) {
    console.error("First-response render failed, serving the plain app:", error)
    send(res, 200, shell, { "Cache-Control": "no-store" })
  }
}
