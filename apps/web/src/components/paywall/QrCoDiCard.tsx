"use client";

import { useEffect, useMemo, useState } from "react";
import type { Http402Challenge } from "@codi402/shared";
import { formatCountdownMs, formatMxnCents } from "@/lib/format";
import { buildQrSvgData } from "@/lib/qr-svg";
import { safeExternalUrl, safeImageDataUrl } from "@/lib/security";

interface QrCoDiCardProps {
  challenge: Http402Challenge["challenge"];
  onExpired: () => void;
  onMockConfirm: () => Promise<void>;
  isConfirmingMock: boolean;
  isPolling: boolean;
}

export function QrCoDiCard({
  challenge,
  onExpired,
  onMockConfirm,
  isConfirmingMock,
  isPolling,
}: QrCoDiCardProps) {
  const qrPayload = challenge.qrPayload ?? "";
  const [remainingMs, setRemainingMs] = useState<number | null>(() =>
    challenge.expiresAt
      ? Math.max(0, new Date(challenge.expiresAt).getTime() - Date.now())
      : null,
  );
  const [copiedPayload, setCopiedPayload] = useState(false);

  const imageDataUrl = useMemo(
    () => safeImageDataUrl(qrPayload),
    [qrPayload],
  );
  const qrSvg = useMemo(
    () => (imageDataUrl ? null : buildQrSvgData(qrPayload)),
    [qrPayload, imageDataUrl],
  );
  const safePayLink = useMemo(
    () => safeExternalUrl(challenge.paymentLinkUrl),
    [challenge.paymentLinkUrl],
  );

  useEffect(() => {
    if (!challenge.expiresAt) {
      setRemainingMs(null);
      return;
    }
    const expiryTime = new Date(challenge.expiresAt).getTime();
    if (Number.isNaN(expiryTime)) {
      setRemainingMs(null);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, expiryTime - Date.now());
      setRemainingMs(diff);
      if (diff === 0) {
        onExpired();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [challenge.expiresAt, onExpired]);

  async function handleCopyQrPayload() {
    if (!qrPayload) return;
    try {
      await navigator.clipboard.writeText(qrPayload);
      setCopiedPayload(true);
      window.setTimeout(() => setCopiedPayload(false), 2500);
    } catch {
      setCopiedPayload(false);
    }
  }

  return (
    <section
      aria-labelledby="codi-challenge-heading"
      className="overflow-hidden rounded-lg border border-border bg-surface"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-subtle px-5 py-3.5">
        <div>
          <p className="font-mono text-[11px] font-semibold text-accent uppercase">
            HTTP 402 · Cobro CoDi
          </p>
          <h2
            id="codi-challenge-heading"
            className="text-sm font-semibold text-text"
          >
            Escanea desde tu app bancaria
          </h2>
        </div>

        <p className="font-mono text-base font-semibold tabular-nums text-text">
          {formatMxnCents(challenge.amountCents)}
        </p>
      </div>

      <div className="space-y-4 p-5">
        {/* Contenedor fijo (208x208) para mantener CLS = 0 */}
        <div className="mx-auto flex h-52 w-52 items-center justify-center rounded-md border border-border-strong bg-white p-2">
          {imageDataUrl ? (
            <img
              src={imageDataUrl}
              alt={`Código QR CoDi para pagar ${formatMxnCents(challenge.amountCents)}`}
              width={192}
              height={192}
              className="h-48 w-48 object-contain"
            />
          ) : qrSvg ? (
            <svg
              role="img"
              aria-label={`Código QR CoDi para pagar ${formatMxnCents(challenge.amountCents)} por ${challenge.title}`}
              viewBox={`-4 -4 ${qrSvg.size + 8} ${qrSvg.size + 8}`}
              width={192}
              height={192}
              shapeRendering="crispEdges"
              className="h-48 w-48"
            >
              <rect
                x={-4}
                y={-4}
                width={qrSvg.size + 8}
                height={qrSvg.size + 8}
                fill="#ffffff"
              />
              <path d={qrSvg.path} fill="#09090b" />
            </svg>
          ) : (
            <div className="p-3 text-center text-xs text-muted">
              QR no disponible visualmente. Usa el enlace de pago o copia la referencia.
            </div>
          )}
        </div>

        <dl className="grid grid-cols-2 divide-x divide-border rounded-md border border-border bg-bg text-xs">
          <div className="p-3">
            <dt className="text-muted">Estado</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-text">
              <span
                aria-hidden="true"
                className={`inline-block h-2 w-2 rounded-full ${
                  isPolling ? "bg-accent" : "bg-muted"
                }`}
              />
              <span>{isPolling ? "Esperando pago" : "Pendiente"}</span>
            </dd>
          </div>
          <div className="p-3">
            <dt className="text-muted">Expira en</dt>
            <dd className="mt-0.5 font-mono font-semibold tabular-nums text-text">
              {remainingMs !== null ? formatCountdownMs(remainingMs) : "—"}
            </dd>
          </div>
        </dl>

        <p className="font-mono text-[11px] text-muted">
          ID: <span className="text-text">{challenge.paymentId}</span>
        </p>

        <div className="flex flex-col gap-2">
          {safePayLink && (
            <a
              href={safePayLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-accent bg-surface px-4 py-2 text-sm font-semibold text-accent no-underline transition-colors hover:bg-surface-subtle sm:border-border-strong sm:text-text"
            >
              Abrir enlace de pago CoDi en celular
            </a>
          )}

          {qrPayload && (
            <button
              type="button"
              onClick={handleCopyQrPayload}
              className="inline-flex min-h-[42px] w-full items-center justify-center rounded-md border border-border bg-surface-subtle px-4 py-2 text-xs font-medium text-text transition-colors hover:border-border-strong"
            >
              {copiedPayload ? "Referencia QR copiada" : "Copiar código QR en texto"}
            </button>
          )}

          {challenge.provider === "pey_mock" && (
            <button
              type="button"
              onClick={onMockConfirm}
              disabled={isConfirmingMock}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-text transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isConfirmingMock
                ? "Confirmando pago simulado..."
                : "Simular pago CoDi (modo demo)"}
            </button>
          )}
        </div>

        <p className="text-[11px] leading-relaxed text-muted">
          Al confirmar en tu banco, esta pantalla desbloquea el recurso automáticamente.
        </p>

        <div className="sr-only" aria-live="polite">
          {copiedPayload ? "Código QR copiado al portapapeles." : ""}
        </div>
      </div>
    </section>
  );
}
