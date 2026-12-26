import { getCategoryCode } from "./catalog.js"

/**
 * Catalog shapes, PostgREST queries and row mapping — pure, no I/O.
 *
 * Shared by the browser (lib/catalogData.ts) and the server function that puts
 * real content in the first HTML (api/page.ts), so both derive exactly the same
 * products, spec codes and related rows. That is why the imports here are
 * relative with a .js extension: Vercel's Node functions resolve neither the
 * "@/" alias nor extensionless paths.
 *
 * NOTE on ids: `CatalogCategory.id` is the DB **slug**, not the uuid — see
 * lib/catalogData.ts.
 */

export interface CatalogCategory {
  /** DB slug — e.g. "desinfectantes". Keys icons, codes, and the URL param. */
  id: string
  uuid: string
  name: string
  description: string
  imageUrl?: string
  imageAlt?: string
}

export interface CatalogProduct {
  /** DB uuid — the canonical key, what quote_request_items will reference. */
  id: string
  /** URL key and image filename — e.g. "lidex-alcohol-gel". */
  slug: string
  name: string
  /** Category slug, to match CatalogCategory.id. */
  categoryId: string
  categoryName: string
  description: string
  presentation: string
  recommendedUse: string
  imageUrl?: string
  /** Datasheet code, e.g. "DSF-03". Position is assigned at fetch time. */
  code: string
}

export interface RawProductRow {
  id: string
  slug: string | null
  name: string
  description: string
  presentation: string
  recommended_use: string
  image_url: string | null
  categories: { slug: string; name: string } | null
}

/**
 * Assigns each product its datasheet code from its position within its own
 * category (products arrive ordered by name, so codes are stable between
 * loads). Done once here rather than per-render, which is what the old
 * mock-backed getProductCode did by rescanning the full product array.
 */
export function toProducts(rows: RawProductRow[]): CatalogProduct[] {
  const positions = new Map<string, number>()
  return rows.map((row) => {
    const categoryId = row.categories?.slug ?? ""
    const position = (positions.get(categoryId) ?? 0) + 1
    positions.set(categoryId, position)
    return {
      id: row.id,
      slug: row.slug ?? row.id,
      name: row.name,
      categoryId,
      categoryName: row.categories?.name ?? "",
      description: row.description,
      presentation: row.presentation,
      recommendedUse: row.recommended_use,
      imageUrl: row.image_url ?? undefined,
      code: `${getCategoryCode(categoryId)}-${String(position).padStart(2, "0")}`,
    }
  })
}

export interface Catalog {
  categories: CatalogCategory[]
  products: CatalogProduct[]
}

export interface RawCategoryRow {
  id: string
  slug: string
  name: string
  description: string
  image_url: string | null
  image_alt: string | null
}

export function toCategories(rows: RawCategoryRow[]): CatalogCategory[] {
  return rows.map((row) => ({
    id: row.slug,
    uuid: row.id,
    name: row.name,
    description: row.description,
    imageUrl: row.image_url ?? `/cat-${row.slug}.webp`,
    imageAlt: row.image_alt ?? row.name,
  }))
}

export const CATEGORIES_QUERY =
  "select=id,slug,name,description,image_url,image_alt&order=sort_order.asc"

export const PRODUCTS_QUERY =
  "select=id,slug,name,description,presentation,recommended_use,image_url,categories(slug,name)&is_active=eq.true&order=name.asc"

/** Builds the catalog from the CATEGORIES_QUERY and PRODUCTS_QUERY rows. */
export function toCatalog(categoryRows: RawCategoryRow[], productRows: RawProductRow[]): Catalog {
  const categories = toCategories(categoryRows)

  // Codes are per-category positions, so they must be computed over the whole
  // catalog ordered by category — not the flat name order the query returns.
  const bySortOrder = new Map(categories.map((c, i) => [c.id, i]))
  const ordered = [...productRows].sort((a, b) => {
    const ai = bySortOrder.get(a.categories?.slug ?? "") ?? Number.MAX_SAFE_INTEGER
    const bi = bySortOrder.get(b.categories?.slug ?? "") ?? Number.MAX_SAFE_INTEGER
    return ai - bi || a.name.localeCompare(b.name, "es")
  })

  return { categories, products: toProducts(ordered) }
}

export interface ProductDetail {
  product: CatalogProduct
  related: CatalogProduct[]
}

/**
 * Exactly what scripts/slugify.mjs can emit: lowercase alphanumerics in
 * hyphen-joined runs, never leading, trailing or doubled (the generator
 * collapses every other character run to a single "-" and trims the ends).
 *
 * Defense in depth only — the query below is already parameter-encoded. This
 * exists so a hostile /producto/:slug never reaches the network at all.
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const PRODUCT_FIELDS = "id,slug,name,description,presentation,recommended_use,image_url"

/**
 * The product, its category, and — embedded through that category — every
 * active sibling ordered by name. One round trip instead of the product query
 * followed by a sibling query, which cost a second full Supabase RTT
 * (~450 ms measured) on the LCP path of every cold product landing.
 */
export function productDetailQuery(slug: string): string {
  return new URLSearchParams({
    select: `${PRODUCT_FIELDS},category_id,categories(slug,name,products(${PRODUCT_FIELDS}))`,
    is_active: "eq.true",
    slug: `eq.${slug}`,
    limit: "1",
    "categories.products.is_active": "eq.true",
    "categories.products.order": "name.asc",
  }).toString()
}

export type RawSiblingRow = Omit<RawProductRow, "categories">

export interface RawProductDetailRow extends Omit<RawProductRow, "categories"> {
  category_id: string | null
  categories: { slug: string; name: string; products: RawSiblingRow[] | null } | null
}

/** Pick one product and its siblings out of an already-loaded catalog. */
export function detailFromCatalog(catalog: Catalog, slug: string): ProductDetail | null {
  const product = catalog.products.find((p) => p.slug === slug)
  if (!product) return null

  const related = catalog.products
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 3)

  return { product, related }
}

/**
 * The product and its related row from one productDetailQuery() result.
 *
 * Returns undefined when the embedded sibling list is missing: the spec code is
 * a position within that list, so numbering without it would be silently wrong.
 */
export function toProductDetail(row: RawProductDetailRow): ProductDetail | undefined {
  const category = row.categories
  if (!row.category_id || !category?.products?.some((r) => r.slug === row.slug)) return undefined

  // Re-attach the category to each embedded sibling so toProducts can number
  // them exactly as the full catalog would.
  const products = toProducts(
    category.products.map((r) => ({ ...r, categories: { slug: category.slug, name: category.name } })),
  )
  const product = products.find((p) => p.slug === row.slug)
  if (!product) return undefined

  return { product, related: products.filter((p) => p.id !== product.id).slice(0, 3) }
}
