import Link from "next/link";

interface SiteHeaderProps {
  current?: "home" | "dashboard" | "paywall";
}

export function SiteHeader({ current = "home" }: SiteHeaderProps) {
  return (
    <header className="border-t-2 border-t-accent border-b border-border bg-surface">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-text no-underline"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-6 items-center justify-center rounded border border-border-strong bg-surface-subtle px-1.5 font-mono text-[11px] font-semibold tracking-tight text-accent"
            >
              402
            </span>
            <span className="tracking-[-0.015em]">Codi402</span>
          </Link>
          <span className="hidden border-l border-border pl-3 font-mono text-[11px] text-muted sm:inline">
            MXN · CoDi / pey
          </span>
        </div>

        <nav aria-label="Navegación principal" className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/p/guia-sat-freelancers-2026"
            aria-current={current === "paywall" ? "page" : undefined}
            className={`inline-flex min-h-[40px] items-center rounded-md px-3 text-sm font-medium no-underline transition-colors ${
              current === "paywall"
                ? "bg-surface-subtle text-text"
                : "text-muted hover:bg-surface-subtle hover:text-text"
            }`}
          >
            Demo Paywall
          </Link>
          <Link
            href="/dashboard"
            aria-current={current === "dashboard" ? "page" : undefined}
            className={`inline-flex min-h-[40px] items-center rounded-md px-3.5 text-sm font-medium no-underline transition-colors ${
              current === "dashboard"
                ? "bg-accent text-accent-text"
                : "border border-border-strong bg-surface text-text hover:bg-surface-subtle"
            }`}
          >
            Panel Creador
          </Link>
        </nav>
      </div>
    </header>
  );
}
