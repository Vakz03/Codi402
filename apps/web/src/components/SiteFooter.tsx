import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-5 px-4 py-12 text-center sm:px-6">
        <div className="flex items-center gap-2 font-mono text-sm font-bold tracking-tight text-text">
          <span className="inline-flex h-5 items-center justify-center rounded-full bg-accent px-2 text-[10px] font-semibold text-accent-text">
            402
          </span>
          <span>Codi402</span>
          <span className="text-border-strong">/</span>
          <span className="font-normal text-muted">AnyVent</span>
        </div>

        <nav
          aria-label="Enlaces de pie de página"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-xs text-muted"
        >
          <Link href="/" className="no-underline transition-colors hover:text-text">
            Inicio
          </Link>
          <Link
            href="/p/guia-sat-freelancers-2026"
            className="no-underline transition-colors hover:text-text"
          >
            Demo Paywall
          </Link>
          <Link
            href="/p/drop-agotado-demo"
            className="no-underline transition-colors hover:text-text"
          >
            Demo 410 Agotado
          </Link>
          <Link href="/dashboard" className="no-underline transition-colors hover:text-text">
            Panel Creador
          </Link>
          <a
            href="https://anyvent.com.mx"
            target="_blank"
            rel="noopener noreferrer"
            className="no-underline transition-colors hover:text-accent"
          >
            anyvent.com.mx
          </a>
        </nav>

        <div className="flex w-full flex-col items-center justify-between gap-2 border-t border-border pt-5 font-mono text-[11px] text-muted sm:flex-row">
          <span>
            © 2026 AnyVent Technologies · codi402/v1 · HTTP 402 sobre CoDi (0% comisión)
          </span>
          <div className="flex items-center gap-4">
            <Link href="/terminos" className="no-underline transition-colors hover:text-text">
              Términos
            </Link>
            <Link href="/privacidad" className="no-underline transition-colors hover:text-text">
              Privacidad
            </Link>
            <Link href="/cookies" className="no-underline transition-colors hover:text-text">
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
