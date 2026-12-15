import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export interface LegalSection {
  id: string;
  title: string;
}

interface LegalShellProps {
  active: "terminos" | "privacidad" | "cookies";
  title: string;
  subtitle: string;
  updatedAt: string;
  sections: LegalSection[];
  children: React.ReactNode;
}

const LEGAL_TABS = [
  { key: "terminos", href: "/terminos", label: "Términos y Condiciones" },
  { key: "privacidad", href: "/privacidad", label: "Aviso de Privacidad" },
  { key: "cookies", href: "/cookies", label: "Política de Cookies" },
] as const;

export function LegalShell({
  active,
  title,
  subtitle,
  updatedAt,
  sections,
  children,
}: LegalShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <SiteHeader />

      <main id="main-content" className="w-full flex-1">
        <section className="anyvent-grid-bg border-b border-border">
          <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-accent uppercase">
                Marco Legal — AnyVent Technologies
              </p>
              <Link
                href="/"
                className="font-mono text-xs text-muted no-underline transition-colors hover:text-text"
              >
                ← Volver al inicio
              </Link>
            </div>

            <h1 className="mt-3 font-mono text-2xl font-bold tracking-[-0.025em] text-[#262626] sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {subtitle}
            </p>
            <p className="mt-4 font-mono text-xs text-muted">
              Última actualización: {updatedAt} · Jurisdicción: Estados Unidos Mexicanos
            </p>

            <nav
              aria-label="Documentos legales"
              className="mt-6 flex flex-wrap gap-2"
            >
              {LEGAL_TABS.map((tab) => (
                <Link
                  key={tab.key}
                  href={tab.href}
                  aria-current={active === tab.key ? "page" : undefined}
                  className={`inline-flex min-h-[36px] items-center rounded-full px-4 font-mono text-xs font-medium no-underline transition-colors ${
                    active === tab.key
                      ? "bg-primary text-accent-text"
                      : "border border-border bg-surface text-muted hover:border-border-strong hover:text-text"
                  }`}
                >
                  {tab.label}
                </Link>
              ))}
            </nav>
          </div>
        </section>

        <div className="mx-auto grid max-w-4xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[220px_1fr] lg:items-start">
          <aside
            aria-label="Índice de contenido"
            className="rounded-2xl border border-border bg-surface-subtle p-4 lg:sticky lg:top-24"
          >
            <p className="font-mono text-[11px] font-semibold tracking-wider text-muted uppercase">
              Contenido
            </p>
            <ol className="mt-3 space-y-1.5 text-xs">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="block py-0.5 text-muted no-underline transition-colors hover:text-accent"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </aside>

          <article className="space-y-8 text-sm leading-relaxed text-text">
            {children}
          </article>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
