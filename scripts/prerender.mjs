/**
 * prerender.mjs — last step of `npm run build`
 *
 * `vite build` leaves dist/index.html as an empty app shell. This keeps that
 * shell as dist/app.html (used by api/page.ts and every other route) and writes
 * home, contacto, nosotros and cotizacion with their content already inside.
 */
import { readFileSync, renameSync, writeFileSync } from "node:fs"

// Picks React's production build, whose markup carries no debug text. It has to be
// set before React loads, hence the dynamic import.
process.env.NODE_ENV = "production"
const { prerender } = await import("../dist-ssr/prerender.js")

const shell = readFileSync("dist/index.html", "utf8")
const pages = await prerender(shell)

renameSync("dist/index.html", "dist/app.html")
for (const [file, html] of Object.entries(pages)) {
  writeFileSync(`dist/${file}`, html)
  console.log(`✓ dist/${file} (${Math.round(html.length / 1024)} KB)`)
}
