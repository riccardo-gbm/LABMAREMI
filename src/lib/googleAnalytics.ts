/**
 * Google Analytics 4 (gtag.js), measurement ID G-ZYFWBEBJD3.
 *
 * Started from the app rather than pasted into index.html as Google suggests:
 * the CSP in vercel.json allows no inline script beyond one hashed handler,
 * and this way the tag stays off everywhere but the live site. Local dev and
 * Vercel preview deployments would otherwise mix test visits into the numbers.
 *
 * Route changes need no hook: GA4's enhanced measurement counts the router's
 * history changes as page views by itself.
 */
const MEASUREMENT_ID = "G-ZYFWBEBJD3"
const LIVE_HOST = /^(www\.)?labmaremi\.com$/

declare global {
  interface Window {
    dataLayer: unknown[]
    gtag: (...args: unknown[]) => void
  }
}

export function initGoogleAnalytics(): void {
  if (!import.meta.env.PROD || !LIVE_HOST.test(window.location.hostname)) return

  window.dataLayer = window.dataLayer || []
  // gtag.js reads `arguments` objects off the queue, not arrays, so this has
  // to stay a plain function exactly as Google's snippet writes it.
  window.gtag = function gtag() {
    window.dataLayer.push(arguments)
  }
  window.gtag("js", new Date())
  // page_location is pinned now because the library processes this queue
  // later (below): a visitor who clicks to another route before then would
  // otherwise have their landing page recorded as wherever they ended up.
  window.gtag("config", MEASUREMENT_ID, { page_location: window.location.href })

  // gtag.js is ~150 KB of third-party script. Injected at t=0 it competed with
  // the route chunk, the Supabase query and the product photo for a mobile
  // connection — all on the LCP path of cold product landings. The queue stub
  // above already records calls, so loading the library after `load` and an
  // idle slot loses nothing except visits that leave within that window.
  const inject = () => {
    const script = document.createElement("script")
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`
    document.head.appendChild(script)
  }
  const afterIdle = () => {
    if (window.requestIdleCallback) window.requestIdleCallback(inject, { timeout: 1500 })
    else window.setTimeout(inject, 1)
  }
  if (document.readyState === "complete") afterIdle()
  else window.addEventListener("load", afterIdle, { once: true })
}
