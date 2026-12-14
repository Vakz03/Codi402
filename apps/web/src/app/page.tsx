import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { ApiPlaygroundCard } from "@/components/home/ApiPlaygroundCard";

const DEMO_RESOURCES = [
  {
    slug: "guia-sat-freelancers-2026",
    title: "Guía SAT para freelancers 2026",
    type: "Artículo Markdown",
    price: "$0.01 MXN",
    mode: "Pase 24h",
  },
  {
    slug: "plantilla-pitch-deck-mx",
    title: "Plantilla Pitch Deck MX",
    type: "Enlace privado",
    price: "$0.01 MXN",
    mode: "1 uso",
  },
  {
    slug: "api-resumen-ejecutivo",
    title: "Endpoint de resumen ejecutivo",
    type: "Endpoint API",
    price: "$0.01 MXN",
    mode: "Por llamada",
  },
  {
    slug: "acceso-drop-edicion-limitada",
    title: "Acceso anticipado edición limitada",
    type: "Cupo limitado",
    price: "$0.01 MXN",
    mode: "Máx. 50 cupos",
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <SiteHeader current="home" />

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        {/* Hero editorial asimetrico */}
        <section
          aria-labelledby="hero-heading"
          className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-10"
        >
          <div>
            <p className="font-mono text-xs font-medium tracking-wider text-accent uppercase">
              Protocolo HTTP 402 · CoDi / MXN
            </p>
            <h1
              id="hero-heading"
              className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-text sm:text-4xl sm:leading-[1.15]"
            >
              Micropagos web y de APIs en pesos mexicanos, con 0% de comisión.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
              Cualquier creador, medio o endpoint responde{" "}
              <code className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[13px] text-text">
                402 Payment Required
              </code>{" "}
              con un QR CoDi dinámico. El cobro liquida directo a tu CLABE y devuelve un
              token criptográfico anti-compartir.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/p/guia-sat-freelancers-2026"
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text no-underline transition-colors hover:bg-accent-hover"
              >
                Probar demo paywall ($5 MXN)
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-border-strong bg-surface px-5 py-2.5 text-sm font-semibold text-text no-underline transition-colors hover:bg-surface-subtle"
              >
                Abrir panel de creadores
              </Link>
            </div>
          </div>

          {/* Ficha tecnica del protocolo HTTP 402 */}
          <aside
            aria-label="Especificación de intercambio HTTP 402"
            className="overflow-hidden rounded-lg border border-border bg-surface"
          >
            <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-4 py-2.5">
              <span className="font-mono text-[11px] font-medium text-muted">
                INTERCAMBIO HTTP · CODI402/V1
              </span>
              <span className="font-mono text-[11px] font-semibold text-accent">
                402 → 200 OK
              </span>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-text">
              <code>{`POST /api/v1/gate/:slug
<- HTTP/1.1 402 Payment Required
<- WWW-Authenticate: CoDi402
<- X-Codi402-Challenge-Id: pay_...

-> X-Payment-Proof: <token_hmac>
<- HTTP/1.1 200 OK (claveRastreo)`}</code>
            </pre>
            <dl className="grid grid-cols-2 divide-x divide-border border-t border-border bg-bg text-xs">
              <div className="px-4 py-2.5">
                <dt className="text-muted">Rango CoDi</dt>
                <dd className="font-mono font-semibold tabular-nums text-text">
                  $1 – $8,000 MXN
                </dd>
              </div>
              <div className="px-4 py-2.5">
                <dt className="text-muted">Comisión / Custodia</dt>
                <dd className="font-mono font-semibold tabular-nums text-accent">
                  0% · Directo CLABE
                </dd>
              </div>
            </dl>
          </aside>
        </section>

        {/* Tira arquitectonica de especificaciones */}
        <section
          aria-labelledby="specs-heading"
          className="mt-12 overflow-hidden rounded-lg border border-border bg-surface"
        >
          <h2 id="specs-heading" className="sr-only">
            Características del protocolo
          </h2>
          <div className="grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="font-mono text-[11px] font-medium text-muted">
                01 · LIQUIDACIÓN DIRECTA
              </p>
              <p className="mt-2 text-base font-semibold tracking-tight tabular-nums text-text">
                $1 a $8,000 MXN
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Sin cuentas previas ni suscripciones. Pago directo vía CoDi a la CLABE
                del creador con 0% de comisión.
              </p>
            </div>
            <div className="p-5">
              <p className="font-mono text-[11px] font-medium text-muted">
                02 · ANTI-COMPARTIR
              </p>
              <p className="mt-2 text-base font-semibold tracking-tight text-text">
                1 uso o Pase temporal
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Tokens <code className="font-mono text-xs">X-Payment-Proof</code>{" "}
                firmados, expiración por horas y límite de cupos{" "}
                <code className="font-mono text-xs">maxUnlocks</code>.
              </p>
            </div>
            <div className="p-5">
              <p className="font-mono text-[11px] font-medium text-muted">
                03 · PORTAL + SDK BYOK
              </p>
              <p className="mt-2 text-base font-semibold tracking-tight text-text">
                4 formatos nativos
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Monetiza artículos Markdown, enlaces privados, archivos de hasta 5 MB y
                endpoints Node con 5 líneas.
              </p>
            </div>
          </div>
        </section>

        {/* Catalogo de demos del seed */}
        <section
          aria-labelledby="demos-heading"
          className="mt-12 border-t border-border pt-10"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="demos-heading"
                className="text-lg font-semibold tracking-tight text-text"
              >
                Recursos demo del entorno
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Rutas públicas generadas por <code className="font-mono text-xs">npm run db:seed</code>.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="text-xs font-medium text-accent no-underline hover:underline"
            >
              Crear tu propio recurso →
            </Link>
          </div>

          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {DEMO_RESOURCES.map((item) => (
              <li key={item.slug}>
                <Link
                  href={`/p/${item.slug}`}
                  className="group flex min-h-[76px] items-center justify-between gap-4 rounded-lg border border-border bg-surface p-4 no-underline transition-colors hover:border-border-strong hover:bg-surface-subtle"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text group-hover:text-accent">
                      {item.title}
                    </p>
                    <p className="mt-1 font-mono text-xs text-muted">
                      {item.type} · {item.mode}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="rounded border border-border bg-bg px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-text">
                      {item.price}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-sm text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                    >
                      →
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <ApiPlaygroundCard />
      </main>

      <SiteFooter />
    </div>
  );
}
