import { AnimatePresence, m } from "framer-motion"
import { ProductCard } from "@/components/catalog/ProductCard"
import type { CatalogProduct } from "@/lib/catalogData"

interface CatalogProductGridProps {
  products: CatalogProduct[]
}

/**
 * Three across only from xl. At lg the sidebar leaves ~185px per
 * card, under the ~195px the CTA needs before its nowrap label
 * starts clipping.
 */
export function CatalogProductGrid({ products }: CatalogProductGridProps) {
  return (
    <m.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {/* initial={false}: the first cards are already on screen in the HTML from
          api/page.ts, so fading them in would make them blink. */}
      <AnimatePresence mode="popLayout" initial={false}>
        {products.map((product, idx) => (
          <m.div
            key={product.id}
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex"
          >
            <ProductCard product={product} priority={idx < 6} />
          </m.div>
        ))}
      </AnimatePresence>
    </m.div>
  )
}
