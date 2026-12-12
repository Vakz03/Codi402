"use client";

import { useState } from "react";

const BYOK_SNIPPET = `import { createCodi402Middleware } from "@codi402/sdk";

const codi = createCodi402Middleware({ peyApiKey: process.env.PEY_API_KEY!, proofSecret: process.env.PROOF_SECRET! });
app.get("/api/premium", codi.protect({ resourceKey: "api-premium", title: "API $2 MXN", priceCents: 200 }), (_req, res) => {
  res.json({ ok: true, data: "Contenido desbloqueado" });
});`;

export function ByokSdkGuide() {
  const [copied, setCopied] = useState<"install" | "code" | null>(null);

  async function copy(text: string, target: "install" | "code") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(target);
      window.setTimeout(() => setCopied(null), 2500);
    } catch {
      setCopied(null);
    }
  }

  return (
    <section
      aria-labelledby="byok-sdk-heading"
      className="rounded-lg border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-medium text-accent uppercase">
            SDK OPEN-SOURCE · MODO BYOK
          </p>
          <h2
            id="byok-sdk-heading"
            className="mt-1 text-lg font-semibold text-text"
          >
            Guía de 5 líneas con <code className="font-mono text-base">@codi402/sdk</code>
          </h2>
          <p className="mt-1 text-sm text-muted">
            Protege cualquier endpoint Node/Express usando tu propia llave{" "}
            <code className="font-mono text-xs">PEY_API_KEY</code> sin intermediarios ni
            custodia de fondos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => copy("npm install @codi402/sdk", "install")}
          className="inline-flex min-h-[38px] items-center rounded-md border border-border-strong bg-surface-subtle px-3 font-mono text-xs font-medium text-text hover:bg-bg"
        >
          {copied === "install" ? "Comando copiado" : "npm install @codi402/sdk"}
        </button>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between gap-2 rounded-t-md border border-b-0 border-border bg-surface-subtle px-3.5 py-2">
          <span className="font-mono text-xs text-muted">
            createCodi402Middleware · Express / Node
          </span>
          <button
            type="button"
            onClick={() => copy(BYOK_SNIPPET, "code")}
            className="inline-flex min-h-[32px] items-center rounded border border-border-strong bg-surface px-2.5 text-xs font-medium text-text hover:bg-bg"
          >
            {copied === "code" ? "Código copiado" : "Copiar código"}
          </button>
        </div>
        <pre className="overflow-x-auto rounded-b-md border border-border bg-bg p-4 font-mono text-xs leading-relaxed text-text">
          <code>{BYOK_SNIPPET}</code>
        </pre>
      </div>

      <p className="mt-3 text-xs text-muted">
        Al confirmar el webhook de pey.mx, emite el token{" "}
        <code className="font-mono">X-Payment-Proof</code> con{" "}
        <code className="font-mono">codi.issueProof(...)</code> para que el cliente
        desbloquee la ruta en su siguiente petición.
      </p>

      <div className="sr-only" aria-live="polite">
        {copied === "install"
          ? "Comando de instalación copiado."
          : copied === "code"
            ? "Ejemplo de SDK BYOK copiado."
            : ""}
      </div>
    </section>
  );
}
