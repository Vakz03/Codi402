"use client";

import { useEffect, useRef, useState } from "react";
import type { UnlockedResourcePayload } from "@codi402/shared";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { ACCESS_MODE_LABELS, formatDateTime } from "@/lib/format";
import { downloadBase64File, safeExternalUrl } from "@/lib/security";

interface UnlockedContentViewProps {
  payload: UnlockedResourcePayload;
  recoveryToken?: string | null;
}

export function UnlockedContentView({
  payload,
  recoveryToken,
}: UnlockedContentViewProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<"clave" | "receipt" | "json" | null>(
    null,
  );

  useEffect(() => {
    containerRef.current?.focus();
  }, []);

  const safeTargetUrl = safeExternalUrl(payload.targetUrl);
  const formattedApiJson =
    payload.apiResult !== undefined
      ? JSON.stringify(payload.apiResult, null, 2)
      : null;

  function buildReceiptText(): string {
    const lines = [
      "=== RECIBO CODI402 ===",
      `Recurso: ${payload.title} (/p/${payload.slug})`,
      `Modo: ${ACCESS_MODE_LABELS[payload.accessMode]}`,
      `Desbloqueado: ${formatDateTime(payload.unlockedAt)}`,
      ...(payload.expiresAt
        ? [`Vigente hasta: ${formatDateTime(payload.expiresAt)}`]
        : []),
      ...(payload.claveRastreo
        ? [`Clave de rastreo CoDi: ${payload.claveRastreo}`]
        : []),
      ...(payload.accessMode === "TIME_PASS" && recoveryToken
        ? [`Codigo de recuperacion (X-Payment-Proof): ${recoveryToken}`]
        : []),
    ];
    return lines.join("\n");
  }

  function handleDownloadFile() {
    setDownloadError(null);
    if (!payload.fileDownloadBase64) {
      setDownloadError("El archivo no está disponible en la respuesta del servidor.");
      return;
    }
    const res = downloadBase64File(
      payload.fileDownloadBase64,
      payload.fileName,
      payload.fileMimeType,
    );
    if (!res.ok) {
      setDownloadError(res.error);
    }
  }

  async function copyText(text: string, kind: "clave" | "receipt" | "json") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      setCopiedKey(null);
    }
  }

  return (
    <section
      ref={containerRef}
      tabIndex={-1}
      aria-labelledby="unlocked-heading"
      className="space-y-5 rounded-lg border border-success-border bg-surface p-5 focus:outline-none sm:p-6"
    >
      <div className="rounded-md border border-success-border bg-success-bg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p
            id="unlocked-heading"
            className="text-sm font-semibold text-success-text"
          >
            Recurso desbloqueado correctamente
          </p>
          <span className="font-mono text-xs text-success-text">
            {ACCESS_MODE_LABELS[payload.accessMode]}
          </span>
        </div>

        <dl className="mt-3 grid gap-2 text-xs text-success-text sm:grid-cols-2">
          <div>
            <dt className="opacity-80">Desbloqueado</dt>
            <dd className="font-medium tabular-nums">
              {formatDateTime(payload.unlockedAt)}
            </dd>
          </div>
          {payload.expiresAt && (
            <div>
              <dt className="opacity-80">Pase vigente hasta</dt>
              <dd className="font-medium tabular-nums">
                {formatDateTime(payload.expiresAt)}
              </dd>
            </div>
          )}
          {payload.claveRastreo && (
            <div className="sm:col-span-2">
              <dt className="opacity-80">Clave de rastreo CoDi</dt>
              <dd className="mt-0.5 flex flex-wrap items-center gap-2">
                <code className="rounded border border-success-border bg-surface px-2 py-0.5 font-mono text-xs text-text">
                  {payload.claveRastreo}
                </code>
                <button
                  type="button"
                  onClick={() => copyText(payload.claveRastreo ?? "", "clave")}
                  className="inline-flex min-h-[34px] items-center rounded border border-success-border bg-surface px-2.5 text-xs font-medium text-success-text hover:bg-surface-subtle"
                >
                  {copiedKey === "clave" ? "Clave copiada" : "Copiar clave"}
                </button>
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-3 border-t border-success-border pt-3">
          <button
            type="button"
            onClick={() => copyText(buildReceiptText(), "receipt")}
            className="inline-flex min-h-[38px] items-center rounded-md border border-success-border bg-surface px-3 text-xs font-semibold text-success-text hover:bg-surface-subtle"
          >
            {copiedKey === "receipt"
              ? "Código de recuperación / recibo copiado"
              : "Copiar código de recuperación / recibo"}
          </button>
        </div>
      </div>

      <div className="sr-only" aria-live="polite">
        {copiedKey === "receipt"
          ? "Código de recuperación y recibo copiados al portapapeles."
          : copiedKey === "clave"
            ? "Clave de rastreo copiada al portapapeles."
            : copiedKey === "json"
              ? "JSON copiado al portapapeles."
              : ""}
      </div>

      {payload.type === "ARTICLE" && (
        <article className="border-t border-border pt-5">
          <h2 className="mb-4 text-xl font-semibold tracking-tight text-text">
            {payload.title}
          </h2>
          {payload.contentMarkdown ? (
            <SafeMarkdown markdown={payload.contentMarkdown} />
          ) : (
            <p className="text-sm text-muted">
              Este artículo no contiene texto adicional.
            </p>
          )}
        </article>
      )}

      {payload.type === "LINK" && (
        <div className="space-y-3 border-t border-border pt-5">
          <h2 className="text-base font-semibold text-text">
            Enlace privado habilitado
          </h2>
          {safeTargetUrl ? (
            <div className="space-y-3">
              <p className="break-all rounded border border-border bg-surface-subtle p-3 font-mono text-xs text-text">
                {safeTargetUrl}
              </p>
              <a
                href={safeTargetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text no-underline transition-colors hover:bg-accent-hover"
              >
                Abrir recurso externo
              </a>
            </div>
          ) : (
            <div
              role="alert"
              className="rounded-md border border-danger-border bg-danger-bg p-3 text-sm text-danger-text"
            >
              El enlace destino fue bloqueado por no usar un protocolo seguro (http/https).
            </div>
          )}
        </div>
      )}

      {payload.type === "FILE" && (
        <div className="space-y-3 border-t border-border pt-5">
          <h2 className="text-base font-semibold text-text">
            Archivo listo para descargar
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-surface-subtle p-4">
            <div className="min-w-0">
              <p className="truncate font-mono text-sm font-medium text-text">
                {payload.fileName ?? "archivo-codi402"}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {payload.fileMimeType ?? "application/octet-stream"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadFile}
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-colors hover:bg-accent-hover"
            >
              Descargar archivo
            </button>
          </div>
          {downloadError && (
            <p role="alert" className="text-sm text-danger-text">
              {downloadError}
            </p>
          )}
        </div>
      )}

      {payload.type === "API_ENDPOINT" && (
        <div className="space-y-3 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-text">
              Respuesta del endpoint protegido
            </h2>
            {formattedApiJson && (
              <button
                type="button"
                onClick={() => copyText(formattedApiJson, "json")}
                className="inline-flex min-h-[36px] items-center rounded border border-border-strong bg-surface px-3 text-xs font-medium text-text hover:bg-surface-subtle"
              >
                {copiedKey === "json" ? "JSON copiado" : "Copiar JSON"}
              </button>
            )}
          </div>
          <pre className="overflow-x-auto rounded-lg border border-border bg-surface-subtle p-4 font-mono text-xs leading-relaxed text-text">
            <code>{formattedApiJson ?? "{}"}</code>
          </pre>
        </div>
      )}
    </section>
  );
}
