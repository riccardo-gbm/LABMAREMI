import type { CatalogCategory, CatalogProduct } from "./catalogModel.js"

/**
 * Titles, descriptions and text splitting for product and catalog pages — pure,
 * and shared by the React pages and api/page.ts so the first HTML and the
 * hydrated page can never disagree.
 */

/**
 * Search-result title. The old "| Suministros de Limpieza en Quito" suffix
 * misdescribed half the catalog (food containers, PPE); "al por mayor"
 * carries the B2B intent for every product and keeps most titles under the
 * ~60 characters Google shows. Shared by the loading state and the loaded
 * page so the title never changes under a crawler.
 */
export function productPageTitle(name: string): string {
  return `${name} al por mayor en Quito | LABMAREMI`
}

const META_DESCRIPTION_SUFFIX = " Cotización para empresas en Quito."
const META_DESCRIPTION_MAX = 155

/**
 * Product copy runs 300–650 characters and Google truncates at ~155, which
 * cut off the Quito/B2B hook that used to sit at the end. Lead with the first
 * sentence (trimmed on a word boundary) and always keep the hook.
 */
export function productMetaDescription(description: string): string {
  const budget = META_DESCRIPTION_MAX - META_DESCRIPTION_SUFFIX.length
  const text = description.replace(/\s+/g, " ").trim()
  const firstSentence = text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text
  let lead = firstSentence
  if (lead.length > budget) {
    const cut = lead.slice(0, budget - 1)
    lead = `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`
  }
  return `${lead}${META_DESCRIPTION_SUFFIX}`
}

export function getProductBreadcrumbs(product: CatalogProduct) {
  return [
    { name: "Inicio", url: "/" },
    { name: "Catálogo", url: "/catalogo" },
    { name: product.categoryName || "Categoría", url: `/catalogo?categoria=${product.categoryId}` },
    { name: product.name, url: `/producto/${product.slug}` },
  ]
}

/**
 * Presentation options are separated by " / " (spaced). A bare slash belongs to
 * the option itself — "c/tapa", "1/2L", "12/25/38/50cm" — and must not split.
 */
export function splitPresentation(value: string): string[] {
  return value
    .split(/\s+\/\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

/** "Uso recomendado" as blocks: blank lines separate, lone newlines are hard wraps. */
export function splitUseBlocks(value: string): string[] {
  return value
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean)
}

export interface CatalogSeoData {
  title: string
  description: string
  canonicalUrl: string
  breadcrumbs: Array<{ name: string; url: string }>
  headerTitle: string
  headerDesc: string
}

/**
 * @param singleCategory  the resolved category, or null while the catalog is
 *   still loading, on error, or when the filter isn't exactly one category.
 * @param rawCategorySlug the untouched `?categoria=` value, used for the
 *   canonical only.
 *
 * WHY THE RAW SLUG IS NEEDED. `singleCategory` is resolved by intersecting the
 * URL param against the loaded category list, so it is null until Supabase
 * answers — even for a perfectly valid slug. Deriving the canonical from it
 * alone made `/catalogo?categoria=desinfectantes` announce
 * `canonical=/catalogo` during loading, and permanently on the error branch.
 * All 11 category URLs are in the sitemap at priority 0.85, so that told Google
 * the pages we submit are duplicates of one another.
 *
 * An unknown slug is the cheaper mistake to make here: those URLs aren't in the
 * sitemap, and once the fetch lands the resolved path corrects them back to
 * `/catalogo`.
 */
export function getCatalogSeo(
  singleCategory?: CatalogCategory | null,
  rawCategorySlug?: string | null,
): CatalogSeoData {
  const title = singleCategory
    ? `${singleCategory.name} e Higiene Industrial en Quito | LABMAREMI`
    : "Catálogo de Productos de Limpieza e Higiene Industrial | LABMAREMI"

  const description = singleCategory
    ? singleCategory.description ||
      `Distribuidor de ${singleCategory.name} para empresas en Quito y Pichincha. Cotización directa y entregas inmediatas.`
    : "Explore nuestro catálogo completo de productos de limpieza, desinfección, protección e higiene industrial para empresas en Quito, Ecuador."

  const canonicalSlug = singleCategory?.id ?? rawCategorySlug ?? null
  const canonicalUrl = canonicalSlug
    ? `https://labmaremi.com/catalogo?categoria=${encodeURIComponent(canonicalSlug)}`
    : "https://labmaremi.com/catalogo"

  const breadcrumbs = [
    { name: "Inicio", url: "/" },
    { name: "Catálogo", url: "/catalogo" },
    ...(singleCategory ? [{ name: singleCategory.name, url: `/catalogo?categoria=${singleCategory.id}` }] : []),
  ]

  const headerTitle = singleCategory ? singleCategory.name : "Catálogo de productos"
  const headerDesc = singleCategory
    ? (singleCategory.description || `Explore nuestra línea de ${singleCategory.name} al por mayor para empresas en Quito y Pichincha.`)
    : "Explore nuestro catálogo completo de limpieza, desinfección, protección e higiene industrial. Entregas en Quito y provincias cercanas."

  return { title, description, canonicalUrl, breadcrumbs, headerTitle, headerDesc }
}
