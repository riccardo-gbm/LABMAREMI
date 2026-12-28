import type { ReactElement } from "react"
import { LazyMotion, domMax } from "framer-motion"
import { renderToString } from "react-dom/server"
import { StaticRouter } from "react-router-dom"

import { fetchBusinessTypes, fetchCategories } from "@/lib/catalogData"
import { STATIC_PAGES, type StaticPage } from "@/lib/pageSeo"
import { getLocalBusinessSchema } from "@/lib/schemaData"
import AboutPage from "@/pages/AboutPage"
import ContactPage from "@/pages/ContactPage"
import HomePage, { type HomeData } from "@/pages/HomePage"
import QuotePage from "@/pages/QuotePage"
import { renderStaticPage } from "../server/pageHtml"

/**
 * Build-time HTML for the pages that are the same for every visit. Runs in Node
 * (scripts/prerender.mjs), never in the browser. Product and catalog pages come
 * from api/page.ts instead, because their content lives in Supabase.
 *
 * React replaces this markup when it starts, so it only has to be right for the
 * first moment and for crawlers.
 */

function renderPage(shell: string, page: StaticPage, element: ReactElement, schemaId?: string): string {
  const main = renderToString(
    <LazyMotion features={domMax}>
      <StaticRouter location={page.path}>{element}</StaticRouter>
    </LazyMotion>,
  )
  return renderStaticPage(
    shell,
    page,
    main,
    schemaId ? { id: schemaId, data: getLocalBusinessSchema() } : undefined,
  )
}

/** Without Supabase the home page is still built, with placeholders for its category cards. */
async function loadHomeData(): Promise<HomeData | undefined> {
  try {
    const [categories, businessTypes] = await Promise.all([fetchCategories(), fetchBusinessTypes()])
    return { categories, businessTypes }
  } catch (error) {
    console.warn("Prerender: home built without categories:", error)
    return undefined
  }
}

/** File name in dist/ → HTML. */
export async function prerender(shell: string): Promise<Record<string, string>> {
  const home = await loadHomeData()
  return {
    "index.html": renderPage(shell, STATIC_PAGES.home, <HomePage initialData={home} />, "home-localbusiness-schema"),
    "contacto.html": renderPage(shell, STATIC_PAGES.contact, <ContactPage />, "contact-localbusiness-schema"),
    "nosotros.html": renderPage(shell, STATIC_PAGES.about, <AboutPage />),
    "cotizacion.html": renderPage(shell, STATIC_PAGES.quote, <QuotePage />),
  }
}
