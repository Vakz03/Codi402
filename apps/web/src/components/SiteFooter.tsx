import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="font-mono">
          codi402/v1 · HTTP 402 Payment Required sobre CoDi · 0% comisión
        </p>
        <nav aria-label="Enlaces de pie de página" className="flex items-center gap-4">
          <Link href="/" className="no-underline hover:text-text">
            Inicio
          </Link>
          <Link
            href="/p/guia-sat-freelancers-2026"
            className="no-underline hover:text-text"
          >
            Demo
          </Link>
          <Link href="/dashboard" className="no-underline hover:text-text">
            Panel Creador
          </Link>
        </nav>
      </div>
    </footer>
  );
}
