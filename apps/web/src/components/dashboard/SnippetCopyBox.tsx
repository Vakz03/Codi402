"use client";

import { useEffect, useState } from "react";

interface SnippetCopyBoxProps {
  slug: string;
}

export function SnippetCopyBox({ slug }: SnippetCopyBoxProps) {
  const [origin, setOrigin] = useState("http://localhost:3000");
  const [copiedTarget, setCopiedTarget] = useState<"url" | "snippet" | null>(
    null,
  );

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin.replace(/\/+$/, ""));
    }
  }, []);

  const publicUrl = `${origin}/p/${slug}`;
  const htmlSnippet = `<a href="${publicUrl}" data-codi402-slug="${slug}" target="_blank" rel="noopener noreferrer">Desbloquear con CoDi (0% comision)</a>`;

  async function copy(value: string, target: "url" | "snippet") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedTarget(target);
      window.setTimeout(() => setCopiedTarget(null), 2500);
    } catch {
      setCopiedTarget(null);
    }
  }

  return (
    <div className="mt-3 space-y-3 rounded-md border border-border bg-surface-subtle p-3.5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-text">Enlace público directo</span>
          <button
            type="button"
            onClick={() => copy(publicUrl, "url")}
            className="inline-flex min-h-[32px] items-center rounded border border-border-strong bg-surface px-2.5 text-xs font-medium text-text hover:bg-bg"
          >
            {copiedTarget === "url" ? "Enlace copiado" : "Copiar enlace"}
          </button>
        </div>
        <p className="mt-1 break-all font-mono text-xs text-muted">{publicUrl}</p>
      </div>

      <div className="border-t border-border pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-text">
            Snippet HTML embebible
          </span>
          <button
            type="button"
            onClick={() => copy(htmlSnippet, "snippet")}
            className="inline-flex min-h-[32px] items-center rounded border border-border-strong bg-surface px-2.5 text-xs font-medium text-text hover:bg-bg"
          >
            {copiedTarget === "snippet" ? "Snippet copiado" : "Copiar HTML"}
          </button>
        </div>
        <pre className="mt-1.5 overflow-x-auto rounded border border-border bg-surface p-2.5 font-mono text-xs text-text">
          <code>{htmlSnippet}</code>
        </pre>
      </div>

      <div className="sr-only" aria-live="polite">
        {copiedTarget === "url"
          ? "Enlace público copiado."
          : copiedTarget === "snippet"
            ? "Snippet HTML copiado."
            : ""}
      </div>
    </div>
  );
}
