import {
  Camera,
  Handshake,
  Rocket,
  ShieldCheck,
  Store,
  TrendingUp,
  Truck,
  UserRound,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react"

import { Card } from "@/components/ui/card"
import { Eyebrow } from "@/components/ui/eyebrow"
import { MediaFrame } from "@/components/ui/media-frame"
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/reveal"
import { Section } from "@/components/ui/section"
import { Timeline, type TimelineEntry } from "@/components/about/Timeline"
import AboutHeroMorph from "@/components/about/AboutHeroMorph"
import { SeoHead } from "@/components/common/SeoHead"
import { STATIC_PAGES } from "@/lib/pageSeo"

const timelineEntries: TimelineEntry[] = [
  {
    year: "2021",
    title: "Fundación de LABMAREMI",
    description:
      "LABMAREMI es fundada por Diego Cango como un proveedor único de insumos de limpieza para negocios.",
    icon: Store,
  },
  {
    year: "2022",
    title: "Primera bodega propia",
    description:
      "El crecimiento de pedidos e inventario nos lleva a abrir una bodega propia y ampliar el catálogo más allá de los productos básicos de limpieza.",
    icon: Warehouse,
  },
  {
    year: "2023",
    title: "Cobertura a provincias cercanas",
    description:
      "Empezamos a entregar fuera de Quito, llegando a negocios en el Valle de los Chillos, Cumbayá y Machachi con rutas periódicas y nuestro propio camión de entregas.",
    icon: Truck,
  },
  {
    year: "2024",
    title: "Ampliación del equipo de trabajo",
    description:
      "Formamos un equipo dedicado a clientes institucionales, hoteles, clínicas y unidades educativas, con seguimiento personalizado.",
    icon: Users,
  },
  {
    year: "2026",
    title: "Lanzamiento de la plataforma digital",
    description:
      "Presentamos nuestro catálogo y proceso de cotización en línea, para que solicitar un pedido sea tan simple como visitar la bodega.",
    icon: Rocket,
  },
]

interface ValueItem {
  title: string
  description: string
  icon: LucideIcon
}

const values: ValueItem[] = [
  {
    title: "Integridad Empresarial",
    description:
      "Actuamos con claridad y responsabilidad en todas nuestras acciones comerciales. La interacción con nuestros clientes y proveedores cumple con las normativas para con el Estado y aporta bienestar y progreso a la comunidad.",
    icon: ShieldCheck,
  },
  {
    title: "Servicio al Cliente",
    description:
      "Tenemos la capacidad de respuesta a los requerimientos y necesidades del mercado, con una actitud proactiva de atención al cliente, asesorando y acompañando al comprador, generando una experiencia satisfactoria y rápida.",
    icon: Handshake,
  },
  {
    title: "Competitividad",
    description:
      "Somos conscientes de la eficiencia y agilidad que se necesita para cumplir con la oportunidad que nos han dado nuestros clientes para servirles con productos óptimos, oportunos y reconocidos en el mercado, fomentando siempre nuevas estrategias innovadoras que nos permiten estar vigentes.",
    icon: TrendingUp,
  },
]

interface TeamPerson {
  name: string
  role: string
  photoUrl?: string
  photoAlt?: string
}

const owners: TeamPerson[] = [
  {
    name: "Diego Cango",
    role: "Gerente de Ventas",
  },
  {
    name: "Juan Carlos Cango",
    role: "Gerente General",
  },
]

function TeamCard({ person }: { person: TeamPerson }) {
  return (
    <Card className="overflow-hidden">
      <MediaFrame
        src={person.photoUrl}
        alt={person.photoAlt ?? person.name}
        fallbackLabel="Foto temporal pendiente"
        fallbackIcon={UserRound}
        badge="Equipo"
        className="aspect-[4/3] rounded-b-none border-0 border-b"
      />
      <div className="p-5">
        <p className="font-display text-lg font-semibold tracking-tight text-foreground">
          {person.name}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{person.role}</p>
      </div>
    </Card>
  )
}

export default function AboutPage() {
  return (
    <>
      <SeoHead
        title={STATIC_PAGES.about.title}
        description={STATIC_PAGES.about.description}
        canonicalUrl={`https://labmaremi.com${STATIC_PAGES.about.path}`}
      />
      <AboutHeroMorph />

      <Section className="border-t">
        <Reveal className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-center">
          <div>
            <Eyebrow>Quiénes somos</Eyebrow>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              Un proveedor de limpieza confiable para su negocio
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              LABMAREMI ECUADOR CIA. LTDA. es una empresa dedicada a la comercialización
              de productos de alta calidad para la limpieza, desinfección e higiene, así
              como de productos complementarios como equipo de protección personal y
              plásticos.
            </p>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Contamos con un recurso humano comprometido con la eficacia que demanda el
              mercado y un sentido de servicio con una atención personalizada.
            </p>
          </div>
          <MediaFrame
            src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=1000&auto=format&fit=crop"
            alt="Trabajo operativo de limpieza profesional"
            fallbackLabel="Espacio para foto familiar de LABMAREMI"
            fallbackIcon={Camera}
            className="aspect-[4/3] shadow-sm"
          />
        </Reveal>
      </Section>
      <Section className="border-t">
        <Reveal>
          <h2 className="mt-1 max-w-2xl font-display text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Nuestra misión y visión
          </h2>
        </Reveal>

        <RevealGroup className="mt-10 grid gap-6 md:grid-cols-2">
          <RevealItem>
            <Card className="h-full p-6">
              <p className="mt-5 tabular-nums text-xl uppercase tracking-[0.16em] text-primary">
                Misión
              </p>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                Brindar al comercio e industria nuestros productos a través de la
                atención, proporcionando comodidad y creando una relación sostenible
                entre los clientes y nuestro servicio.
              </p>
            </Card>
          </RevealItem>
          <RevealItem>
            <Card className="h-full p-6">
              <p className="mt-5 tabular-nums text-xl uppercase tracking-[0.16em] text-primary">
                Visión
              </p>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                Ser una empresa eficaz, dinámica y rentable, reconocida por su
                compromiso con la excelencia, que llega a las necesidades de nuestros
                clientes a través del esfuerzo y diligencia de todo el personal y
                socios estratégicos.
              </p>
            </Card>
          </RevealItem>
        </RevealGroup>

        <Reveal className="mt-10" delay={0.05}>
          <h2 className="mt-10 max-w-2xl font-display text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Valores estratégicos
          </h2>
        </Reveal>
        <RevealGroup className="mt-10 grid gap-4 md:grid-cols-3">
          {values.map((value) => (
            <RevealItem key={value.title}>
              <Card className="h-full p-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-secondary text-primary">
                  <value.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-4 font-display text-lg font-semibold tracking-tight text-foreground">
                  {value.title}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {value.description}
                </p>
              </Card>
            </RevealItem>
          ))}
        </RevealGroup>
      </Section>

      <Section className="border-y bg-secondary/40">
        <Reveal className="grid gap-10 lg:grid-cols-[2fr_3fr] lg:items-start">
          <div>
            <Eyebrow>Nuestra historia</Eyebrow>
            <h2 className="mt-4 max-w-2xl font-display text-3xl font-bold tracking-tight text-foreground md:text-4xl">
              Cinco años de servicio y abastecimiento continuo
            </h2>
            <MediaFrame
              src="https://images.unsplash.com/photo-1528740561666-dc2479dc08ab?q=80&w=1000&auto=format&fit=crop"
              alt="Productos de limpieza organizados para abastecimiento"
              fallbackLabel="Espacio para foto de bodega y productos"
              fallbackIcon={Warehouse}
              badge="Bodega"
              className="mt-8 aspect-[4/3] shadow-sm"
            />
          </div>
          <div className="max-w-2xl">
            <Timeline entries={timelineEntries} />
          </div>
        </Reveal>
      </Section>

      <Section>
        <Reveal>
          <Eyebrow>Nuestro equipo</Eyebrow>
          <h2 className="mt-4 max-w-2xl font-display text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            Las personas detrás de cada entrega
          </h2>
        </Reveal>

        <Reveal className="mt-10" delay={0.05}>
          <p className="tabular-nums text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Dirección
          </p>
          <RevealGroup className="mt-4 grid gap-6 sm:grid-cols-2">
            {owners.map((person) => (
              <RevealItem key={person.name}>
                <TeamCard person={person} />
              </RevealItem>
            ))}
          </RevealGroup>
        </Reveal>

        <Reveal className="mt-10" delay={0.08}>
          <p className="tabular-nums text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Equipo operativo
          </p>
          <MediaFrame
            fallbackLabel="Foto próximamente"
            fallbackIcon={Users}
            badge="Equipo"
            className="mt-4 aspect-[16/9]"
          />
        </Reveal>

        <Reveal>
        <p className="mt-8 text-xs text-muted-foreground">
        </p>
        </Reveal>
      </Section>
    </>
  )
}
