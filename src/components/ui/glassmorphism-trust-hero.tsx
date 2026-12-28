import { Suspense, lazy } from "react"
import { useReducedMotion } from "framer-motion"
import {
  Briefcase,
  Building,
  Factory,
  School,
  ShieldCheck,
  Utensils,
} from "lucide-react"

// The canvas is purely decorative (aria-hidden below) and is the only thing on
// the public critical path pulling in framer-motion's animation runtime. Lazy
// so the h1 — the LCP element — paints before it loads.
const HeroFloatingCanvas = lazy(() => import("@/components/hero/HeroFloatingCanvas"))
import { InteractiveHoverLink } from "@/components/ui/interactive-hover-button"
import { TextLoop } from "@/components/ui/text-loop"

const clientSegments = [
  { name: "Hoteles", icon: Building },
  { name: "Restaurantes", icon: Utensils },
  { name: "Oficinas", icon: Briefcase },
  { name: "Clínicas", icon: ShieldCheck },
  { name: "Instituciones Educativas", icon: School },
  { name: "Industrias", icon: Factory },
]

export default function GlassmorphismTrustHero() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="relative flex min-h-[calc(100dvh-4rem)] w-full flex-col overflow-hidden border-b bg-background text-foreground">
      <div className="relative flex min-h-[clamp(440px,130vw,580px)] flex-1 items-center justify-center pt-[7dvh] sm:min-h-[clamp(430px,38vw,580px)] sm:pt-20">
        <div className="absolute inset-0 z-0 opacity-90" aria-hidden="true">
          <Suspense fallback={null}>
            <HeroFloatingCanvas />
          </Suspense>
        </div>

        {/* Centered wordmark + CTAs */}
        <div className="relative z-20 flex flex-col items-center justify-center space-y-3 p-4 text-center max-[360px]:space-y-1.5 sm:p-6 md:p-8">
          {/* div, not p: TextLoop renders block-level divs, invalid inside <p> */}
          <div className="labmaremi-hero-fade-in labmaremi-hero-delay-100 flex flex-wrap items-baseline justify-center gap-x-1.5 text-[min(3.4vw,0.875rem)] font-semibold text-foreground/80 sm:text-lg md:text-xl">
            Entregas
            <TextLoop
              className="text-left font-bold text-black [clip-path:inset(0_-100%)]"
              interval={2.5}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              trigger={!reduceMotion}
            >
              <span>inmediatas</span>
              <span>el mismo día</span>
              <span>en Quito</span>
              <span>en provincias cercanas</span>
            </TextLoop>
          </div>

          {/* No fade classes here: the wordmark is the LCP element and must
              paint immediately. The cascade around it (tagline, CTAs, marquee)
              keeps the entrance choreography. The page's h1 is the descriptive
              line under the sector panel. */}
          <p className="text-[min(9.4vw,2.25rem)] font-display font-bold leading-none text-[#0066cc] sm:text-6xl lg:text-7xl xl:text-8xl tracking-tight break-words">
            LABMAREMI
          </p>

          <div className="labmaremi-hero-fade-in labmaremi-hero-delay-400 flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3">
            <InteractiveHoverLink
              to="/cotizacion"
              text="Solicitar cotización"
              size="sm"
              className="w-[min(52vw,195px)] sm:w-auto justify-center bg-blue-600 px-4 py-2.5 text-xs sm:text-sm sm:px-8 sm:py-6 text-white shadow-md hover:bg-blue-700 transition-colors"
              dotClassName="left-3"
            />
            <InteractiveHoverLink
              to="/catalogo"
              text="Ver catálogo"
              variant="outline"
              size="sm"
              className="w-[min(52vw,195px)] sm:w-auto justify-center border border-primary/20 bg-white px-4 py-2.5 text-xs sm:text-sm sm:px-8 sm:py-6 text-primary hover:bg-primary/5 transition-colors shadow-sm"
              dotClassName="left-3"
            />
          </div>
        </div>
      </div>

      <div className="relative z-20 mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 md:pb-8 lg:px-8">
        {/* Bottom: sector marquee panel. Shortened on mobile to make room for WhatsApp widget. */}
        <div className="labmaremi-hero-fade-in labmaremi-hero-delay-500 relative flex w-[calc(100%-4.5rem)] sm:w-full self-start flex-col justify-center overflow-hidden rounded-xl border border-slate-200 bg-white py-3 sm:py-4 shadow-sm">
          <h2 className="mb-2 px-4 text-xs font-bold tracking-wider text-muted-foreground sm:px-6 sm:text-[15px] md:px-8">
            Atendemos sectores como:
          </h2>

          <div
            className="relative flex overflow-hidden"
            style={{
              maskImage:
                "linear-gradient(to right, transparent, black 18%, black 82%, transparent)",
              WebkitMaskImage:
                "linear-gradient(to right, transparent, black 18%, black 82%, transparent)",
            }}
          >
            <div className="labmaremi-hero-marquee flex gap-10 whitespace-nowrap px-4">
              {[0, 1, 2].flatMap((copy) =>
                clientSegments.map((client) => (
                  <div
                    key={`${client.name}-${copy}`}
                    className="flex cursor-default items-center gap-2 text-muted-foreground transition hover:scale-105 hover:text-foreground"
                  >
                    <client.icon
                      className="h-6 w-6 text-primary"
                      aria-hidden="true"
                    />
                    <span className="text-lg font-semibold">{client.name}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Narrower on mobile for the same reason as the panel: the WhatsApp widget. */}
        <h1 className="mt-2 w-[calc(100%-4.5rem)] text-center text-xs text-muted-foreground sm:w-full">
          Productos de limpieza e higiene para empresas en Quito
        </h1>
      </div>
    </section>
  )
}
