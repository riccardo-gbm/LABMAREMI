import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import App from "@/App"
import { ProductDetailPage, routePrefetchers } from "@/lib/publicRoutes"
import { prefetchProductDetail, seedPageData } from "@/lib/catalogData"
import { PAGE_DATA_ID, type PageData } from "@/lib/pageData"
import { initGoogleAnalytics } from "@/lib/googleAnalytics"
import { PRODUCT_IMAGE_OVERRIDES } from "../generated/product-image-overrides"
import "./index.css"

initGoogleAnalytics()

// Product and catalog pages arrive with their content and data already in the
// HTML (api/page.ts). Absent in dev, on other routes, and if Supabase was down
// when the page was built; everything below then fetches as usual.
const embedded = document.getElementById(PAGE_DATA_ID)
if (embedded?.textContent) seedPageData(JSON.parse(embedded.textContent) as PageData)

// When direct-landing on /producto/:slug, pre-warm the route chunk, catalog
// data query, and product image in parallel at t=0 before React mounts,
// collapsing the sequential waterfall and reducing LCP to under 1.8s.
const path = window.location.pathname
if (path.startsWith("/producto/")) {
  ProductDetailPage.prefetch()
  const slug = path.replace(/^\/producto\//, "").split(/[?#]/)[0]
  if (slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    prefetchProductDetail(slug)
    // Most photos live at <bucket>/<slug>.webp; the generated overrides list
    // the few that don't (or have no photo), so the guess never spends LCP
    // bandwidth on a 404. hasOwn, not `in`: "constructor" is a valid slug.
    const src = Object.hasOwn(PRODUCT_IMAGE_OVERRIDES, slug)
      ? PRODUCT_IMAGE_OVERRIDES[slug]
      : `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/product-images/${slug}.webp`
    if (src) new Image().src = src
  }
}

function start() {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// With real content on screen, wait for the route chunk: mounting sooner would
// replace that content with the Suspense placeholder for a moment. Home is in
// the entry chunk, so it has no prefetcher and starts at once.
const prefetchPage = path.startsWith("/producto/") ? ProductDetailPage.prefetch : routePrefetchers[path]
if (prefetchPage && document.querySelector("[data-prerendered]")) {
  void prefetchPage().then(start)
} else {
  start()
}
