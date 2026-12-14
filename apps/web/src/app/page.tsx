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

      <main id="main-content" className="w-full flex-1">
        {/* Hero con grilla arquitectonica estilo AnyVent */}
        <section
          aria-labelledby="hero-heading"
          className="anyvent-grid-bg border-b border-border"
        >
          <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-10">
            <div>
              <p className="font-mono text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                AnyVent · Protocolo HTTP 402 · CoDi / MXN
              </p>
              <h1
                id="hero-heading"
                className="mt-4 font-mono text-3xl font-bold tracking-[-0.03em] text-[#262626] sm:text-5xl sm:leading-[1.08]"
              >
                Micropagos web y de APIs en MXN, con 0% de comisión.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted">
                Cualquier creador, medio o endpoint responde{" "}
                <code className="rounded-md border border-border bg-surface px-1.5 py-0.5 font-mono text-[13px] text-text">
                  402 Payment Required
                </code>{" "}
                con un QR CoDi dinámico. El cobro liquida directo a tu CLABE y devuelve un
                token criptográfico anti-compartir.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/p/guia-sat-freelancers-2026"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-accent px-6 py-2.5 font-mono text-sm font-semibold text-accent-text no-underline transition-colors hover:bg-accent-hover"
                >
                  Probar demo ($0.01 MXN)
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-primary px-6 py-2.5 font-mono text-sm font-semibold text-accent-text no-underline transition-colors hover:bg-primary-hover"
                >
                  Panel de creadores
                </Link>
              </div>
            </div>

            {/* Ficha tecnica del protocolo HTTP 402 */}
            <aside
              aria-label="Especificación de intercambio HTTP 402"
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-5 py-3">
                <span className="font-mono text-[11px] font-medium text-muted">
                  INTERCAMBIO HTTP · CODI402/V1
                </span>
                <span className="font-mono text-[11px] font-semibold text-accent">
                  402 → 200 OK
                </span>
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-xs leading-6 text-text">
                <code>{`POST /api/v1/gate/:slug
<- HTTP/1.1 402 Payment Required
<- WWW-Authenticate: CoDi402
<- X-Codi402-Challenge-Id: pay_...

-> X-Payment-Proof: <token_hmac>
<- HTTP/1.1 200 OK (claveRastreo)`}</code>
              </pre>
              <dl className="grid grid-cols-2 divide-x divide-border border-t border-border bg-surface-subtle text-xs">
                <div className="px-5 py-3">
                  <dt className="font-mono text-[11px] text-muted">Rango CoDi</dt>
                  <dd className="mt-0.5 font-mono font-semibold tabular-nums text-text">
                    $0.01 – $8,000 MXN
                  </dd>
                </div>
                <div className="px-5 py-3">
                  <dt className="font-mono text-[11px] text-muted">Comisión / Custodia</dt>
                  <dd className="mt-0.5 font-mono font-semibold tabular-nums text-accent">
                    0% · Directo CLABE
                  </dd>
                </div>
              </dl>
            </aside>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          {/* Tira arquitectonica de especificaciones */}
          <section
            aria-labelledby="specs-heading"
            className="overflow-hidden rounded-2xl border border-border bg-surface-subtle"
          >
            <h2 id="specs-heading" className="sr-only">
              Características del protocolo
            </h2>
            <div className="grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="p-6 transition-colors hover:bg-surface">
                <p className="font-mono text-[11px] font-semibold text-accent">
                  01 · LIQUIDACIÓN DIRECTA
                </p>
                <p className="mt-2.5 font-mono text-base font-bold tracking-tight tabular-nums text-text">
                  $0.01 a $8,000 MXN
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Sin cuentas previas ni suscripciones. Pago directo vía CoDi a la CLABE
                  del creador con 0% de comisión.
                </p>
              </div>
              <div className="p-6 transition-colors hover:bg-surface">
                <p className="font-mono text-[11px] font-semibold text-accent">
                  02 · ANTI-COMPARTIR
                </p>
                <p className="mt-2.5 font-mono text-base font-bold tracking-tight text-text">
                  1 uso o Pase temporal
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Tokens <code className="font-mono text-xs">X-Payment-Proof</code>{" "}
                  firmados, expiración por horas y límite de cupos{" "}
                  <code className="font-mono text-xs">maxUnlocks</code>.
                </p>
              </div>
              <div className="p-6 transition-colors hover:bg-surface">
                <p className="font-mono text-[11px] font-semibold text-accent">
                  03 · PORTAL + SDK BYOK
                </p>
                <p className="mt-2.5 font-mono text-base font-bold tracking-tight text-text">
                  4 formatos nativos
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Monetiza artículos Markdown, enlaces privados, archivos de hasta 5 MB y
                  endpoints Node con 5 líneas.
                </p>
              </div>
            </div>
          </section>

          {/* Catalogo de demos del seed */}
          <section
            aria-labelledby="demos-heading"
            className="mt-14"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-accent uppercase">
                  Entorno en vivo
                </p>
                <h2
                  id="demos-heading"
                  className="mt-1 font-mono text-xl font-bold tracking-tight text-[#262626]"
                >
                  Recursos demo ($0.01 MXN)
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Rutas públicas con cobro CoDi real simbólico. También puedes validar{" "}
                  <Link
                    href="/p/drop-agotado-demo"
                    className="font-mono text-xs text-accent underline underline-offset-2"
                  >
                    /p/drop-agotado-demo (410 SOLD_OUT)
                  </Link>
                  .
                </p>
              </div>
              <Link
                href="/dashboard"
                className="font-mono text-xs font-semibold text-accent no-underline hover:underline"
              >
                Crear tu propio recurso →
              </Link>
            </div>

            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {DEMO_RESOURCES.map((item, idx) => (
                <li key={item.slug}>
                  <Link
                    href={`/p/${item.slug}`}
                    className="group flex min-h-[84px] items-center justify-between gap-4 rounded-2xl border border-border bg-surface-subtle p-5 no-underline transition-colors hover:border-border-strong hover:bg-surface"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-semibold text-accent">
                        0{idx + 1} · {item.type.toUpperCase()}
                      </p>
                      <p className="mt-1 truncate font-mono text-sm font-semibold text-text group-hover:text-accent">
                        {item.title}
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted">
                        {item.mode}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="rounded-full border border-border bg-surface px-3 py-1 font-mono text-xs font-semibold tabular-nums text-text">
                        {item.price}
                      </span>
                      <span
                        aria-hidden="true"
                        className="font-mono text-sm text-muted transition-colors group-hover:text-accent"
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
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
