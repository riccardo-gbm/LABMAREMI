/**
 * test-first-response.mjs — proof: every public page arrives with its content
 *
 * Reads every URL from the sitemap and checks the raw HTML,
 * without running JavaScript: its own title, description, canonical, one <h1>,
 * and, for products and categories, the embedded data React starts from. Also checks that invented products
 * answer 404 and that link-preview bots get the same page as everyone else.
 *
 * READ-ONLY. Needs no credentials.
 *
 * Run:  node scripts/test-first-response.mjs                      (production)
 *       node scripts/test-first-response.mjs https://<preview-url>
 */

const DOMAIN = "https://labmaremi.com"
const base = (process.argv[2] ?? DOMAIN).replace(/\/$/, "")
const CONCURRENCY = 8

const get = (path, userAgent = "Mozilla/5.0") =>
  fetch(base + path, { headers: { "user-agent": userAgent }, signal: AbortSignal.timeout(20_000) })
const first = (html, re) => html.match(re)?.[1] ?? ""
const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")

const failures = []
const fail = (path, why) => failures.push(`${path} — ${why}`)

const sitemap = await (await get("/sitemap.xml")).text()
const paths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)]
  .map((m) => m[1].replace(DOMAIN, ""))
if (paths.length < 100) fail("/sitemap.xml", `only ${paths.length} URLs`)

const titles = new Map()

async function check(path) {
  const res = await get(path)
  const html = await res.text()
  if (res.status !== 200) return fail(path, `status ${res.status}`)

  const title = decode(first(html, /<title>([^<]*)<\/title>/))
  if (titles.has(title)) fail(path, `same title as ${titles.get(title)}: ${title}`)
  titles.set(title, path)

  if (!first(html, /<meta name="description" content="([^"]+)"/)) fail(path, "no description")
  const canonical = decode(first(html, /<link rel="canonical" href="([^"]*)"/))
  if (canonical !== DOMAIN + path) fail(path, `canonical is "${canonical}"`)
  const headings = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => decode(m[1].replace(/<[^>]*>/g, "")).trim())
  if (headings.length !== 1 || !headings[0]) fail(path, `${headings.length} <h1> elements`)

  if (!path.startsWith("/producto/") && !path.startsWith("/catalogo")) return

  try {
    const data = JSON.parse(first(html, /id="page-data">([\s\S]*?)<\/script>/))
    if (path.startsWith("/producto/")) {
      const { product } = data.detail
      if (path !== `/producto/${product.slug}`) fail(path, `data is for ${product.slug}`)
      if (headings[0] !== product.name.trim()) fail(path, "heading is not the product name")
      if (!decode(html).includes(product.description)) fail(path, "description text missing")
    } else if (!data.catalog.products.length) fail(path, "no products in data")
  } catch (error) {
    fail(path, `embedded data unreadable: ${error.message}`)
  }
}

const queue = [...paths]
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      await check(path).catch((error) => fail(path, error.message))
    }
  }),
)

for (const path of ["/producto/este-producto-no-existe", "/producto/tarrinas-desechables/otra", "/producto/%3Cscript%3E"]) {
  const { status } = await get(path)
  if (status !== 404) fail(path, `expected 404, got ${status}`)
}

for (const path of ["/", "/app.html"]) {
  const html = await (await get(path)).text()
  if (!html.includes("data-prerendered")) fail(path, "home content missing")
}

const [visitor, bot] = await Promise.all(
  ["Mozilla/5.0", "WhatsApp/2.23"].map(async (ua) => (await get(paths.at(-1), ua)).text()),
)
if (visitor !== bot) fail(paths.at(-1), "link-preview bots get a different page")

for (const failure of failures) console.log(`✗ ${failure}`)
console.log(`\n${paths.length} pages checked, ${failures.length} problems.`)
process.exit(failures.length ? 1 : 0)
