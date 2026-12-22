import type { Catalog, ProductDetail } from "./catalogModel.js"

/** id of the JSON block api/page.ts embeds in the HTML and main.tsx reads. */
export const PAGE_DATA_ID = "page-data"

/** Data for the page being served. Exactly one of the two is set. */
export interface PageData {
  catalog?: Catalog
  detail?: ProductDetail
}
