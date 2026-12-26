import {
  CATEGORIES_QUERY,
  PRODUCTS_QUERY,
  SLUG_PATTERN,
  detailFromCatalog,
  productDetailQuery,
  toCatalog,
  toCategories,
  toProductDetail,
  type Catalog,
  type CatalogCategory,
  type ProductDetail,
  type RawCategoryRow,
  type RawProductDetailRow,
  type RawProductRow,
} from "@/lib/catalogModel"
import type { PageData } from "@/lib/pageData"

export type { Catalog, CatalogCategory, CatalogProduct, ProductDetail } from "@/lib/catalogModel"

/**
 * Live catalog data layer — the public-page counterpart to adminDashboard.ts.
 *
 * NOTE on ids: `CatalogCategory.id` is the DB **slug**, not the uuid. The icon
 * map (lib/icons.ts), the spec codes (lib/catalog.ts) and the `?categoria=`
 * URL param are all keyed by that string, so mapping slug → id keeps every
 * one of them working unchanged. The uuid is kept as `uuid` for joins.
 */

export interface CatalogBusinessType {
  id: string
  name: string
  description: string
}

const getHeaders = () => ({
  apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
})

/**
 * Categories only (in sort_order). The home page needs nothing else — fetching
 * the full catalog there put ~138 product rows plus a locale sort on the
 * landing route's critical path only to be thrown away.
 */
export async function fetchCategories(): Promise<CatalogCategory[]> {
  const baseUrl = import.meta.env.VITE_SUPABASE_URL

  const res = await fetch(
    `${baseUrl}/rest/v1/categories?${CATEGORIES_QUERY}`,
    { headers: getHeaders() },
  )
  if (!res.ok) throw new Error(`HTTP error ${res.status}`)

  return toCategories(await res.json())
}

let catalogCache: { data: Catalog; timestamp: number } | null = null
let catalogInFlightPromise: Promise<Catalog> | null = null
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes

/** Categories (in sort_order) plus every active product (by name). Serves from in-memory cache when fresh. */
export async function fetchCatalog(forceRefresh = false): Promise<Catalog> {
  if (!forceRefresh && catalogCache && Date.now() - catalogCache.timestamp < CACHE_TTL_MS) {
    return catalogCache.data
  }

  if (!forceRefresh && catalogInFlightPromise) {
    return catalogInFlightPromise
  }

  const runFetch = async (): Promise<Catalog> => {
    try {
      const headers = getHeaders()
      const baseUrl = import.meta.env.VITE_SUPABASE_URL

      const [categoriesRes, productsRes] = await Promise.all([
        fetch(`${baseUrl}/rest/v1/categories?${CATEGORIES_QUERY}`, { headers }),
        fetch(`${baseUrl}/rest/v1/products?${PRODUCTS_QUERY}`, { headers })
      ])

      if (!categoriesRes.ok) throw new Error(`HTTP error ${categoriesRes.status}`)
      if (!productsRes.ok) throw new Error(`HTTP error ${productsRes.status}`)

      const [categoriesData, productsData] = await Promise.all([
        categoriesRes.json(),
        productsRes.json()
      ])

      const catalog = toCatalog(categoriesData as RawCategoryRow[], productsData as RawProductRow[])
      catalogCache = { data: catalog, timestamp: Date.now() }
      return catalog
    } finally {
      catalogInFlightPromise = null
    }
  }

  catalogInFlightPromise = runFetch()
  return catalogInFlightPromise
}

/** Starts the product photo download as soon as its URL is known, ahead of
 * the React re-render that mounts the <img>, which then hits the memory cache. */
function warmImage(url: string | null | undefined): void {
  if (url) new Image().src = url
}

const productDetailCache = new Map<string, { data: ProductDetail | null; timestamp: number }>()
const productDetailInFlight = new Map<string, Promise<ProductDetail | null>>()

/**
 * One product by slug, plus its category siblings — needed both for the
 * "productos relacionados" row and to derive the product's own spec code.
 *
 * WHY THIS IS NOT JUST fetchCatalog(). The spec code is a product's position
 * within its own category, so this used to load the entire catalog — 161 rows
 * with full description and recommended_use copy, ~205 KB — to render a single
 * page. useAsync kills any fetch at 5 s, and Googlebot's throttled renderer lost
 * that race often enough to leave 18 live product pages sitting in Search
 * Console under "Soft 404" and "Duplicada: el usuario no ha indicado ninguna
 * versión canónica".
 *
 * A position within one category only needs that one category, so the cold path
 * is one scoped query: the product with its siblings embedded through its
 * category, ordered by name. That matches what the full catalog produced — it
 * sorted by category sort_order then name, and within a single category that
 * reduces to name order — so the codes and the related row are unchanged.
 *
 * Three tiers, cheapest first:
 *   1. catalogCache is fresh (arrived via /catalogo) — no network at all.
 *   2. this slug was fetched or prefetched recently — no network at all.
 *   3. cold — one query, falling back to the full catalog if the embedded
 *      sibling list is missing, since a missing sibling list would silently
 *      renumber the spec code rather than fail loudly.
 */
export async function fetchProductBySlug(
  slug: string,
): Promise<ProductDetail | null> {
  if (!SLUG_PATTERN.test(slug)) return null

  if (catalogCache && Date.now() - catalogCache.timestamp < CACHE_TTL_MS) {
    return detailFromCatalog(catalogCache.data, slug)
  }

  const cached = productDetailCache.get(slug)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) return cached.data

  const existing = productDetailInFlight.get(slug)
  if (existing) return existing

  const run = (async (): Promise<ProductDetail | null> => {
    try {
      const headers = getHeaders()
      const baseUrl = import.meta.env.VITE_SUPABASE_URL

      const res = await fetch(`${baseUrl}/rest/v1/products?${productDetailQuery(slug)}`, { headers })
      if (!res.ok) throw new Error(`HTTP error ${res.status}`)

      const row = ((await res.json()) as RawProductDetailRow[])[0]
      if (!row) {
        productDetailCache.set(slug, { data: null, timestamp: Date.now() })
        return null
      }
      warmImage(row.image_url)

      // Without the sibling list the spec code can't be derived, so fall back
      // to the full catalog rather than numbering this product "01".
      const detail = toProductDetail(row) ?? detailFromCatalog(await fetchCatalog(), slug)
      productDetailCache.set(slug, { data: detail, timestamp: Date.now() })
      return detail
    } finally {
      productDetailInFlight.delete(slug)
    }
  })()

  productDetailInFlight.set(slug, run)
  return run
}

/**
 * Loads the data api/page.ts embedded in this page's HTML into the caches above,
 * so the first render has content without waiting on Supabase.
 */
export function seedPageData(page: PageData): void {
  const timestamp = Date.now()
  if (page.catalog) catalogCache = { data: page.catalog, timestamp }
  if (page.detail) productDetailCache.set(page.detail.product.slug, { data: page.detail, timestamp })
}

/** The catalog if it is already in memory and fresh, otherwise null. No I/O. */
export function peekCatalog(): Catalog | null {
  return catalogCache && Date.now() - catalogCache.timestamp < CACHE_TTL_MS ? catalogCache.data : null
}

/** One product if it is already in memory and fresh, otherwise null. No I/O. */
export function peekProductDetail(slug: string): ProductDetail | null {
  const catalog = peekCatalog()
  if (catalog) return detailFromCatalog(catalog, slug)
  const cached = productDetailCache.get(slug)
  return cached && Date.now() - cached.timestamp < CACHE_TTL_MS ? cached.data : null
}

/** Pre-warms one product's data into memory on hover/focus over its link. */
export function prefetchProductDetail(slug: string): void {
  if (SLUG_PATTERN.test(slug)) {
    fetchProductBySlug(slug).catch(() => {})
  }
}

export async function fetchBusinessTypes(): Promise<CatalogBusinessType[]> {
  const headers = getHeaders()
  const baseUrl = import.meta.env.VITE_SUPABASE_URL
  
  const res = await fetch(`${baseUrl}/rest/v1/business_types?select=id,name,description&order=name.asc`, { headers })
  if (!res.ok) throw new Error(`HTTP error ${res.status}`)
  
  const data = await res.json()
  return data ?? []
}
