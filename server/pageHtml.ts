import type { Catalog, CatalogCategory, CatalogProduct, ProductDetail } from "../src/lib/catalogModel.js"
import { getCategoryCode } from "../src/lib/catalog.js"
import { getWhatsAppProductUrl } from "../src/lib/contact.js"
import { PAGE_DATA_ID, type PageData } from "../src/lib/pageData.js"
import {
  PRICE_ON_REQUEST,
  getCatalogSeo,
  getProductBreadcrumbs,
  productMetaDescription,
  productPageTitle,
  splitPresentation,
  splitUseBlocks,
  type StaticPage,
} from "../src/lib/pageSeo.js"
import { getBreadcrumbSchema } from "../src/lib/schemaData.js"

/**
 * Turns the built index.html into a page that already contains its product or
 * category: title, description, canonical, visible content and the data React
 * needs to take over. Pure string work — api/page.ts does the I/O.
 *
 * The markup reuses the Tailwind classes of the React components it stands in
 * for (ProductDetailPage, CatalogPage, ProductCard, MediaFrame, PageHeader), so
 * the swap to React is not visible. If one of those changes its layout, change
 * it here too; nothing breaks if you forget, the page only shifts on load.
 */

const DOMAIN = "https://labmaremi.com"
/** Same first page size as useCatalogFilters.ts. */
const PAGE_SIZE = 24

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** JSON inside <script>: escaping "<" is what stops "</script>" in product copy from closing it. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c")
}

function absoluteUrl(url: string): string {
  return url.startsWith("http") ? url : `${DOMAIN}${url}`
}

interface PageHead {
  title: string
  description: string
  canonicalUrl: string
  ogType: "website" | "product"
  imageUrl?: string
  /** `id` must match the one the React page passes to <JsonLd>, or the schema duplicates. */
  schema?: { id: string; data: Record<string, unknown> }
}

/** The same tags SeoHead.tsx sets; it updates these in place after React mounts. */
function headHtml(head: PageHead): string {
  const title = esc(head.title)
  const description = esc(head.description)
  const url = esc(head.canonicalUrl)
  const image = esc(absoluteUrl(head.imageUrl ?? "/logo1.webp"))
  return `<title>${title}</title>
  <meta name="description" content="${description}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${url}" />
  <meta property="og:type" content="${head.ogType}" />
  <meta property="og:site_name" content="LABMAREMI ECUADOR CIA. LTDA." />
  <meta property="og:locale" content="es_EC" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:image" content="${image}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${image}" />${
    head.schema
      ? `\n  <script type="application/ld+json" id="${head.schema.id}">${scriptJson(head.schema.data)}</script>`
      : ""
  }`
}

function replaceBlock(html: string, name: string, content: string): string {
  const open = `<!--${name}-->`
  const close = `<!--/${name}-->`
  const start = html.indexOf(open)
  const end = html.indexOf(close)
  if (start === -1 || end < start) throw new Error(`index.html is missing the ${name} markers`)
  return html.slice(0, start) + content + html.slice(end + close.length)
}

function fillShell(shell: string, head: PageHead, main: string): string {
  // data-prerendered tells main.tsx there is real content to keep on screen
  // until the page's code has loaded.
  return replaceBlock(
    replaceBlock(shell, "page-head", headHtml(head)),
    "page-main",
    `<main data-prerendered class="flex-1 bg-background font-sans text-foreground">${main}</main>`,
  )
}

/** Home, contact, about and quote: markup rendered at build time by src/prerender.tsx. */
export function renderStaticPage(shell: string, page: StaticPage, main: string, schema?: PageHead["schema"]): string {
  return fillShell(
    shell,
    {
      title: page.title,
      description: page.description,
      canonicalUrl: `${DOMAIN}${page.path}`,
      ogType: "website",
      schema,
    },
    main,
  )
}

function assemble(shell: string, head: PageHead, main: string, data: PageData): string {
  const html = fillShell(shell, head, main)
  const end = html.lastIndexOf("</body>")
  if (end === -1) throw new Error("index.html has no </body>")
  const script = `<script type="application/json" id="${PAGE_DATA_ID}">${scriptJson(data)}</script>\n`
  return html.slice(0, end) + script + html.slice(end)
}

const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8"
const CTA =
  "group relative inline-flex cursor-pointer items-center justify-center overflow-hidden whitespace-nowrap rounded-full text-center font-semibold border border-transparent bg-primary text-primary-foreground shadow-sm text-sm w-full"
const OUTLINE_BUTTON =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium text-sm border bg-background shadow-sm h-10 rounded-md px-6 w-full"

function icon(paths: string, className = "h-4 w-4"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="${className}">${paths}</svg>`
}
const CHEVRON = `<li aria-hidden="true">${icon('<path d="m9 18 6-6-6-6"/>', "h-3.5 w-3.5")}</li>`
const ARROW_LEFT = icon('<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>')
const MESSAGE = icon(
  '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  "h-4 w-4 fill-emerald-500/20 stroke-[2.25] text-emerald-600",
)

function mediaHtml(product: CatalogProduct, priority: boolean, className: string): string {
  const content = product.imageUrl
    ? `<img src="${esc(product.imageUrl)}" alt="${esc(product.name)}" width="600" height="600" loading="${priority ? "eager" : "lazy"}" fetchpriority="${priority ? "high" : "auto"}" decoding="async" class="h-full w-full object-cover" />`
    : `<div class="flex h-full min-h-[180px] w-full flex-col items-center justify-center gap-3 p-6 text-center"><span class="max-w-[14rem] text-sm font-medium text-muted-foreground">Imagen referencial del producto</span></div>`
  return `<div class="relative overflow-hidden border-primary/10 bg-gradient-to-br from-secondary via-background to-accent/50 ${className}">${content}</div>`
}

function cardHtml(product: CatalogProduct, priority = false): string {
  return `<div class="flex"><div class="group relative flex w-full flex-col overflow-hidden rounded-lg border bg-card text-card-foreground shadow-sm">
${mediaHtml(product, priority, "aspect-[4/3] rounded-lg rounded-b-none border-0 border-b")}
<div class="flex flex-1 flex-col p-5">
<h3 class="font-display text-lg font-semibold leading-snug tracking-tight text-foreground"><a href="/producto/${esc(product.slug)}" class="rounded-sm outline-none after:absolute after:inset-0 after:content-['']">${esc(product.name)}</a></h3>
<p class="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">${esc(product.description)}</p>
<div class="mt-auto pt-5"><a href="/cotizacion?productos=${esc(product.slug)}" rel="nofollow" class="${CTA} z-10 h-9 px-5">Solicitar cotización</a></div>
</div></div></div>`
}

function presentationHtml(value: string): string {
  const items = splitPresentation(value)
  // Same rule as PresentationPills: three show, the rest stay in the DOM.
  const collapsible = items.length - 3 > 1
  const pills = items.map(
    (item, i) =>
      `<div${collapsible && i >= 3 ? " hidden" : ""} class="inline-flex items-center border border-primary/35 bg-primary/5 text-primary tabular-nums text-xs font-medium tracking-wide rounded-full px-3 py-1 shadow-2xs">${esc(item)}</div>`,
  )
  const more = collapsible
    ? `<span class="rounded-full px-2 py-1 text-xs font-medium text-primary">+${items.length - 3} más</span>`
    : ""
  return `<div class="flex flex-wrap gap-2 py-0.5">${pills.join("")}${more}</div>`
}

/** Longest description that fits the three-line clamp at the desktop width. */
const CLAMPED_CHARS = 260
/** Holds the place of ExpandToggle, so nothing moves when React adds the real one. */
const SEE_MORE = `<span class="mt-1.5 inline-block text-sm font-medium text-primary">Ver más</span>`

function useHtml(value: string): string {
  const blocks = splitUseBlocks(value)
  if (blocks.length < 2) return `<div class="line-clamp-3">${esc(blocks[0] ?? "")}</div>`
  // Same rule as SpecValue: two show, the rest stay in the DOM.
  const hidden = (i: number) => (i >= 2 ? " hidden" : "")
  const more =
    blocks.length > 2 ? SEE_MORE : ""
  if (blocks.every((block, i) => block.startsWith(`${i + 1}. `))) {
    const items = blocks.map((b, i) => `<li class="pl-1"${hidden(i)}>${esc(b.slice(`${i + 1}. `.length))}</li>`)
    return `<ol class="list-decimal space-y-2 pl-5 marker:text-muted-foreground">${items.join("")}</ol>${more}`
  }
  return `<div class="space-y-2">${blocks.map((b, i) => `<p${hidden(i)}>${esc(b)}</p>`).join("")}</div>${more}`
}

function specRow(label: string, value: string): string {
  return `<div class="grid gap-1 px-5 py-3 sm:grid-cols-[160px_1fr] sm:gap-4 sm:items-baseline"><dt class="tabular-nums text-xs uppercase tracking-[0.14em] text-muted-foreground sm:pt-0.5">${label}</dt><dd class="text-sm leading-relaxed text-foreground">${value}</dd></div>`
}

export function renderProductPage(shell: string, detail: ProductDetail): string {
  const { product, related } = detail
  const categoryUrl = `/catalogo?categoria=${esc(encodeURIComponent(product.categoryId))}`

  const main = `
<section class="py-12 md:py-16 pb-0 pt-8 md:pb-0 md:pt-10"><div class="${CONTAINER}"><nav aria-label="Ruta de navegación"><ol class="flex flex-wrap items-center gap-1.5 tabular-nums text-xs uppercase tracking-[0.14em] text-muted-foreground"><li><a href="/catalogo">Catálogo</a></li>${CHEVRON}<li><a href="${categoryUrl}">${esc(product.categoryName || "Categoría")}</a></li>${CHEVRON}<li aria-current="page" class="text-foreground">${esc(product.code)}</li></ol></nav></div></section>
<section class="pb-12 pt-6 md:pb-16"><div class="${CONTAINER}"><div class="grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-14">
<div>${mediaHtml(product, true, "aspect-square rounded-lg border shadow-sm max-sm:mx-auto max-sm:w-3/4")}</div>
<div>
${product.categoryName ? `<div class="inline-flex items-center rounded-full border border-transparent bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">${esc(product.categoryName)}</div>` : ""}
<h1 class="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-foreground md:text-4xl">${esc(product.name)}</h1>
<div class="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground line-clamp-3">${esc(product.description)}</div>${product.description.length > CLAMPED_CHARS ? SEE_MORE : ""}
<div class="mt-5 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
<a href="/cotizacion?productos=${esc(product.slug)}" rel="nofollow" class="${CTA} h-10 px-7">Solicitar cotización</a>
<a href="${esc(getWhatsAppProductUrl(product.name, product.code))}" target="_blank" rel="noopener noreferrer" class="${OUTLINE_BUTTON} border-emerald-500/40 text-emerald-700">${MESSAGE}Cotizar por WhatsApp</a>
<a href="/catalogo" class="${OUTLINE_BUTTON} border-input">${ARROW_LEFT}Volver al catálogo</a>
</div>
<dl class="mt-5 divide-y rounded-xl border">${specRow("Presentación", presentationHtml(product.presentation))}${specRow("Precio", PRICE_ON_REQUEST)}${specRow("Uso recomendado", useHtml(product.recommendedUse))}</dl>
<p class="mt-3 text-xs text-muted-foreground">Atención corporativa y entregas en Quito, Pichincha y provincias aledañas.</p>
</div></div></div></section>${
    related.length > 0
      ? `
<section class="py-12 md:py-16 border-t bg-secondary/40"><div class="${CONTAINER}"><h2 class="mt-4 font-display text-2xl font-bold tracking-tight text-foreground">Productos relacionados</h2><div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${related.map((p) => cardHtml(p)).join("")}</div></div></section>`
      : ""
  }`

  return assemble(
    shell,
    {
      title: productPageTitle(product.name, product.slug),
      description: productMetaDescription(product.description),
      canonicalUrl: `${DOMAIN}/producto/${product.slug}`,
      ogType: "product",
      imageUrl: product.imageUrl,
      schema: { id: "product-breadcrumb-schema", data: getBreadcrumbSchema(getProductBreadcrumbs(product)) },
    },
    main,
    { detail },
  )
}

const FILTER_ITEM =
  "relative inline-flex items-center gap-2 overflow-hidden rounded-lg border px-3 py-2 text-xs font-medium w-full justify-between"
const FILTER_ACTIVE = "border-primary bg-primary text-primary-foreground"
const FILTER_IDLE = "border-input bg-background text-muted-foreground"

/** @param category the single category being viewed, or null for the whole catalog. */
export function renderCatalogPage(shell: string, catalog: Catalog, category: CatalogCategory | null): string {
  const seo = getCatalogSeo(category)
  const matching = category ? catalog.products.filter((p) => p.categoryId === category.id) : catalog.products
  // A category lists every product, so each one has a plain link pointing at it
  // even where the React grid paginates.
  const shown = category ? matching : matching.slice(0, PAGE_SIZE)

  const filters = catalog.categories
    .map(
      (c) =>
        `<a href="/catalogo?categoria=${esc(encodeURIComponent(c.id))}" class="${FILTER_ITEM} ${c.id === category?.id ? FILTER_ACTIVE : FILTER_IDLE}"><span class="text-left">${esc(c.name)}</span><span class="tabular-nums text-[10px] tracking-widest">${esc(getCategoryCode(c.id))}</span></a>`,
    )
    .join("")

  const main = `
<header class="border-b bg-secondary/40"><div class="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 md:py-14 lg:px-8"><h1 class="font-display text-3xl font-bold tracking-tight text-foreground md:text-5xl">${esc(seo.headerTitle)}</h1><p class="mt-3 max-w-2xl text-base text-muted-foreground md:text-lg">${esc(seo.headerDesc)}</p></div></header>
<section class="pb-12 pt-8 md:pb-16 md:pt-10"><div class="${CONTAINER}">
<div aria-hidden="true" class="rounded-lg border bg-card shadow-sm p-4 md:p-5"><div class="flex h-11 items-center rounded-md border border-input bg-background pl-9 text-sm text-muted-foreground">Buscar por nombre o descripción…</div></div>
<div class="mt-8 grid gap-6 lg:grid-cols-[220px_1fr] lg:items-start lg:gap-8">
<div class="hidden lg:block"><h2 class="mb-3 tabular-nums text-xs uppercase tracking-[0.16em] text-muted-foreground">Categorías</h2><div class="flex flex-col gap-1.5"><a href="/catalogo" class="${FILTER_ITEM} ${category ? FILTER_IDLE : FILTER_ACTIVE}">Todas</a>${filters}</div></div>
<div>
<div class="mb-5 flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between"><div aria-hidden="true" class="block h-11 w-full rounded-md border border-ring/20 bg-background lg:hidden"></div><p class="tabular-nums text-xs uppercase tracking-[0.16em] text-muted-foreground">${Math.min(matching.length, PAGE_SIZE)} de ${matching.length} productos</p>${category ? `<a href="/catalogo" class="inline-flex h-8 items-center justify-center rounded-md border border-input bg-background px-3 text-xs font-medium shadow-sm">Limpiar filtros</a>` : ""}</div>
<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">${shown.map((p, i) => cardHtml(p, i < 6)).join("")}</div>
</div></div></div></section>`

  return assemble(
    shell,
    {
      title: seo.title,
      description: seo.description,
      canonicalUrl: seo.canonicalUrl,
      ogType: "website",
      imageUrl: category?.imageUrl,
      schema: { id: "catalog-breadcrumb-schema", data: getBreadcrumbSchema(seo.breadcrumbs) },
    },
    main,
    { catalog },
  )
}
