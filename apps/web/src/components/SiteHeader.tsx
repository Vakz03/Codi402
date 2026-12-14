import Link from "next/link";

interface SiteHeaderProps {
  current?: "home" | "dashboard" | "paywall";
}

export function SiteHeader({ current = "home" }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 px-4 pt-4 pb-2 sm:px-6">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 rounded-full border border-border bg-surface px-4 py-2 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-mono text-sm font-bold tracking-tight text-text no-underline"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-6 items-center justify-center rounded-full bg-accent px-2 font-mono text-[11px] font-semibold tracking-tight text-accent-text"
            >
              402
            </span>
            <span>Codi402</span>
          </Link>
          <a
            href="https://anyvent.com.mx"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden border-l border-border pl-3 font-mono text-[11px] text-muted no-underline transition-colors hover:text-accent sm:inline"
          >
            by AnyVent
          </a>
        </div>

        <nav aria-label="Navegación principal" className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/p/guia-sat-freelancers-2026"
            aria-current={current === "paywall" ? "page" : undefined}
            className={`inline-flex min-h-[38px] items-center rounded-full px-3.5 font-mono text-xs font-medium no-underline transition-colors sm:text-[13px] ${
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
            className={`inline-flex min-h-[38px] items-center rounded-full px-4 font-mono text-xs font-semibold no-underline transition-colors sm:text-[13px] ${
              current === "dashboard"
                ? "bg-accent text-accent-text"
                : "bg-primary text-accent-text hover:bg-primary-hover"
            }`}
          >
            Panel Creador
          </Link>
        </nav>
      </div>
    </header>
  );
}
