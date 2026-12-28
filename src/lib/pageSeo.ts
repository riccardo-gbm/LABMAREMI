import type { CatalogCategory, CatalogProduct } from "./catalogModel.js"

/**
 * Titles, descriptions and text splitting for product and catalog pages — pure,
 * and shared by the React pages and api/page.ts so the first HTML and the
 * hydrated page can never disagree.
 */

/**
 * Products whose catalog name isn't what most buyers type. Only the search
 * title changes; the page keeps the catalog name. "tarrinas plasticas" has
 * about four times the searches of "tarrinas desechables" in Ecuador.
 */
const PRODUCT_SEARCH_NAMES: Record<string, string> = {
  "tarrinas-desechables": "Tarrinas Plásticas Desechables",
}

/**
 * Search-result title. The old "| Suministros de Limpieza en Quito" suffix
 * misdescribed half the catalog (food containers, PPE); "al por mayor"
 * carries the B2B intent for every product and keeps most titles under the
 * ~60 characters Google shows. Shared by the loading state and the loaded
 * page so the title never changes under a crawler.
 */
export function productPageTitle(name: string, slug?: string): string {
  const searchName = slug && Object.hasOwn(PRODUCT_SEARCH_NAMES, slug) ? PRODUCT_SEARCH_NAMES[slug] : name
  return `${searchName} al por mayor en Quito | LABMAREMI`
}

/** Shown instead of a number: prices are negotiated with each client, never published. */
export const PRICE_ON_REQUEST = "A solicitar en cotización"

const META_DESCRIPTION_SUFFIX = " Precio según cotización para empresas en Quito."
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

/** Titles and descriptions of the pages that are the same for every visit. */
export const STATIC_PAGES = {
  home: {
    path: "/",
    title: "Productos de Limpieza al por mayor en Quito | LABMAREMI",
    description:
      "Distribuidor de productos de limpieza, desinfección, protección e higiene para empresas en Quito y Pichincha. Solicite su cotización al por mayor.",
  },
  quote: {
    path: "/cotizacion",
    title: "Solicitar Cotización de Productos de Limpieza | LABMAREMI",
    description:
      "Solicite una cotización de productos de limpieza, desinfección e higiene para su empresa en Quito y Pichincha.",
  },
  contact: {
    path: "/contacto",
    title: "Contacto y Ubicación en Quito | LABMAREMI",
    description:
      "Póngase en contacto con LABMAREMI ECUADOR CIA. LTDA. por WhatsApp o correo. Atención directa para abastecimiento de limpieza en Quito y Pichincha.",
  },
  about: {
    path: "/nosotros",
    title: "Sobre Nosotros | Distribuidor de Limpieza en Quito | LABMAREMI",
    description:
      "Conozca a LABMAREMI ECUADOR CIA. LTDA., distribuidor de insumos de limpieza, desinfección e higiene institucional en Quito y Pichincha desde 2021.",
  },
} as const

export type StaticPage = (typeof STATIC_PAGES)[keyof typeof STATIC_PAGES]

interface CategoryCopy {
  /** Search title, without the brand. */
  title: string
  /** Text under the title in Google. Keep it under ~155 characters. */
  description: string
  /** Paragraph under the page heading. */
  intro: string
}

/**
 * Search copy per category slug. The page heading stays the category's own
 * name: categories are ranges, so a single product (a degreaser, say) belongs
 * in the text, never in the name. Mention only what the category really holds.
 * A category missing here falls back to its name and description in Supabase.
 */
const CATEGORY_COPY: Record<string, CategoryCopy> = {
  "materiales-limpieza": {
    title: "Utensilios de Limpieza al por mayor en Quito",
    description:
      "Escobas, trapeadores, mopas, paños, fibras y carros de limpieza para empresas en Quito. Solicite su cotización al por mayor.",
    intro:
      "Escobas, trapeadores, mopas, paños, fibras, recogedores y carros de limpieza para el uso diario en empresas, hoteles, restaurantes e industrias. Cotizamos al por mayor con entregas en Quito y provincias cercanas.",
  },
  papel: {
    title: "Papel Higiénico Industrial y Toallas de Mano en Quito",
    description:
      "Papel higiénico industrial jumbo y convencional, toallas de mano y servilletas para empresas en Quito. Solicite su cotización al por mayor.",
    intro:
      "Papel higiénico industrial en rollo jumbo, papel higiénico convencional, toallas de mano en rollo o dobladas en Z y servilletas. Productos para baños, comedores y áreas de servicio de empresas en Quito.",
  },
  "equipos-proteccion": {
    title: "Equipos de Protección Personal (EPP) en Quito",
    description:
      "Guantes, mascarillas, respiradores, cascos, botas, orejeras y ropa de protección para empresas en Quito. Solicite su cotización al por mayor.",
    intro:
      "Guantes de nitrilo, caucho y cuero, mascarillas, respiradores, cascos, protección auditiva, botas y ropa impermeable. Equipos de protección personal para industrias, cocinas, bodegas y personal de limpieza.",
  },
  "fundas-basura": {
    title: "Fundas de Basura Industriales en Quito",
    description:
      "Fundas de basura negras y de colores, de pequeñas a superjumbo, para empresas en Quito. Solicite su cotización al por mayor.",
    intro:
      "Fundas de basura negras y de colores en tamaños pequeño, mediano, jumbo y superjumbo, para desechos comunes, orgánicos e infecciosos. Indíquenos el tamaño y la cantidad que necesita y le preparamos una cotización.",
  },
  empaques: {
    title: "Fundas Plásticas y Material de Empaque en Quito",
    description:
      "Fundas tipo camiseta, rollos precortados, stretch film, papel aluminio y cinta de embalaje para empresas en Quito. Solicite su cotización.",
    intro:
      "Fundas plásticas tipo camiseta, fundas en rollo de polietileno de alta densidad, stretch film, film alimenticio, papel aluminio, papel encerado y cinta de embalaje para conservar, proteger y transportar sus productos.",
  },
  "limpieza-industrial": {
    title: "Químicos Industriales de Limpieza en Quito",
    description:
      "Detergentes, desengrasantes, cloro, antisarro y desinfectantes para la industria en Quito. Solicite su cotización al por mayor.",
    intro:
      "Línea de químicos para la industria de alimentos y la industria en general: detergentes, desengrasantes, cloro granulado y en pastillas, antisarro, blanqueador, ácido peracético y removedor de cemento.",
  },
  "higiene-personal": {
    title: "Jabón Líquido y Alcohol Gel al por mayor en Quito",
    description:
      "Jabón líquido antibacterial, alcohol gel y desengrasante de manos para el personal de su empresa en Quito. Solicite su cotización.",
    intro:
      "Jabón líquido antibacterial, alcohol gel y desengrasante de manos para la higiene del personal y de los clientes en cualquier tipo de negocio.",
  },
  desinfectantes: {
    title: "Químicos Institucionales de Limpieza en Quito",
    description:
      "Desinfectantes, cloro líquido, ambientales, ceras, limpiavidrios y más químicos de limpieza para instituciones y empresas en Quito.",
    intro:
      "Línea de químicos para la limpieza diaria de oficinas, hoteles, restaurantes e instituciones: desinfectantes, cloro líquido, ambientales, ceras para pisos, limpiavidrios, lustramuebles, limpiahornos y eliminador de sarro.",
  },
  desechables: {
    title: "Desechables para Alimentos al por mayor en Quito",
    description:
      "Tarrinas plásticas, contenedores, vasos, platos y cubiertos desechables o ecológicos para negocios de comida en Quito. Solicite su cotización.",
    intro:
      "Tarrinas plásticas con tapa, contenedores para comida, vasos, platos, cubiertos, sorbetes y envases de aluminio, con opciones ecológicas. Envases desechables para restaurantes, cafeterías y servicios de entrega.",
  },
  "insumos-bano": {
    title: "Gavetas, Tachos y Pallets Plásticos en Quito",
    description:
      "Gavetas, tachos de reciclaje, pallets, baldes, bandejas y atomizadores plásticos para empresas en Quito. Solicite su cotización al por mayor.",
    intro:
      "Gavetas, pallets, bandejas, baldes, atomizadores y tachos de reciclaje para organizar bodegas, cocinas y áreas de producción.",
  },
  salud: {
    title: "Línea Hospitalaria y Antisépticos en Quito",
    description:
      "Clorhexidina, alcohol antiséptico, yodopovidona, detergente enzimático y suero fisiológico para clínicas y empresas en Quito.",
    intro:
      "Clorhexidina, alcohol antiséptico, yodopovidona, agua oxigenada, detergente enzimático, desinfectante OPA y suero fisiológico para clínicas, consultorios y áreas de salud.",
  },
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
  // Known from the URL alone, so the title is right before Supabase answers.
  const copySlug = singleCategory?.id ?? rawCategorySlug
  const copy = copySlug && Object.hasOwn(CATEGORY_COPY, copySlug) ? CATEGORY_COPY[copySlug] : undefined

  const title = copy
    ? `${copy.title} | LABMAREMI`
    : singleCategory
    ? `${singleCategory.name} al por mayor en Quito | LABMAREMI`
    : "Catálogo de Productos de Limpieza e Higiene Industrial | LABMAREMI"

  const description = copy
    ? copy.description
    : singleCategory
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
    ? copy?.intro || (singleCategory.description || `Explore nuestra línea de ${singleCategory.name} al por mayor para empresas en Quito y Pichincha.`)
    : "Explore nuestro catálogo completo de limpieza, desinfección, protección e higiene industrial. Entregas en Quito y provincias cercanas."

  return { title, description, canonicalUrl, breadcrumbs, headerTitle, headerDesc }
}
