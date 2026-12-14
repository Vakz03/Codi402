"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  Http402Challenge,
  UnlockedResourcePayload,
} from "@codi402/shared";
import { apiClient } from "@/lib/api-client";
import { formatMxnCents } from "@/lib/format";
import { buildQrSvgData } from "@/lib/qr-svg";
import { normalizeUiError, safeExternalUrl } from "@/lib/security";

const DEMO_API_SLUG = "api-resumen-ejecutivo";

export function ApiPlaygroundCard() {
  const [inputText, setInputText] = useState(
    "Reporte Q4: ingresos crecieron 28% con 0% comisiones CoDi.",
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [httpStatus, setHttpStatus] = useState<number | null>(null);
  const [rawJson, setRawJson] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<Http402Challenge["challenge"] | null>(
    null,
  );
  const [unlocked, setUnlocked] = useState<UnlockedResourcePayload | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const unlockingProofRef = useRef<string | null>(null);
  const inputTextRef = useRef(inputText);
  inputTextRef.current = inputText;

  const qrSvg = useMemo(
    () => (challenge?.qrPayload ? buildQrSvgData(challenge.qrPayload) : null),
    [challenge?.qrPayload],
  );
  const safePayLink = useMemo(
    () => safeExternalUrl(challenge?.paymentLinkUrl),
    [challenge?.paymentLinkUrl],
  );

  const unlockWithToken = useCallback(async (proofToken: string) => {
    if (unlockingProofRef.current === proofToken) return;
    unlockingProofRef.current = proofToken;
    try {
      const res = await apiClient.gate.access(DEMO_API_SLUG, {
        proofToken,
        text: inputTextRef.current.trim() || undefined,
      });
      setHttpStatus(res.status);
      if (res.status === 200 && "data" in res) {
        setUnlocked(res.data);
        setChallenge(null);
        setRawJson(JSON.stringify({ ok: true, data: res.data }, null, 2));
      } else if ("error" in res) {
        setErrorMessage(normalizeUiError(res.error.message));
        setRawJson(JSON.stringify({ ok: false, error: res.error }, null, 2));
      }
    } finally {
      if (unlockingProofRef.current === proofToken) {
        unlockingProofRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    if (!challenge) return;
    let cancelled = false;
    const id = window.setInterval(async () => {
      if (cancelled) return;
      try {
        const res = await apiClient.payments.getById(challenge.paymentId);
        if (cancelled || !res.ok) return;
        if (res.data.status === "PAID" && res.data.proofToken) {
          cancelled = true;
          await unlockWithToken(res.data.proofToken);
        } else if (res.data.status === "EXPIRED") {
          cancelled = true;
          setChallenge(null);
          setErrorMessage("El cobro CoDi expiró. Vuelve a ejecutar la llamada.");
        }
      } catch {
        // Reintentar en siguiente ciclo
      }
    }, 2500);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [challenge, unlockWithToken]);

  async function handleRunRequest(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setUnlocked(null);

    try {
      const res = await apiClient.gate.access(DEMO_API_SLUG, {
        text: inputText.trim() || undefined,
      });
      setHttpStatus(res.status);

      if (res.status === 402 && "challenge" in res) {
        setChallenge(res.challenge.challenge);
        setRawJson(JSON.stringify(res.challenge, null, 2));
      } else if (res.status === 200 && "data" in res) {
        setUnlocked(res.data);
        setChallenge(null);
        setRawJson(JSON.stringify({ ok: true, data: res.data }, null, 2));
      } else if ("error" in res) {
        setChallenge(null);
        setErrorMessage(normalizeUiError(res.error.message));
        setRawJson(JSON.stringify({ ok: false, error: res.error }, null, 2));
      }
    } catch {
      setHttpStatus(null);
      setChallenge(null);
      setRawJson(null);
      setErrorMessage(
        "No hay conexión con apps/api en http://localhost:4000. Levanta el backend con npm run dev:api para probar el flujo en vivo.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleMockConfirm() {
    if (!challenge) return;
    setIsConfirming(true);
    setErrorMessage(null);
    try {
      const res = await apiClient.payments.mockConfirm(challenge.paymentId);
      if (!res.ok) {
        setErrorMessage(normalizeUiError(res.error.message));
        return;
      }
      if (res.data.status === "PAID" && res.data.proofToken) {
        await unlockWithToken(res.data.proofToken);
      }
    } catch {
      setErrorMessage("Error al confirmar el pago simulado.");
    } finally {
      setIsConfirming(false);
    }
  }

  return (
    <section
      aria-labelledby="playground-heading"
      className="mt-14 rounded-2xl border border-border bg-surface-subtle p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.12em] text-accent uppercase">
            PLAYGROUND EN VIVO · $0.01 MXN / LLAMADA
          </p>
          <h2
            id="playground-heading"
            className="mt-1 font-mono text-lg font-bold tracking-tight text-[#262626]"
          >
            Inspecciona el protocolo HTTP 402 en tiempo real
          </h2>
          <p className="mt-1 text-sm text-muted">
            Ejecuta <code className="font-mono text-xs">POST /api/v1/gate/{DEMO_API_SLUG}</code>{" "}
            sin token para recibir el reto CoDi, liquídalo y observa el desbloqueo{" "}
            <code className="font-mono text-xs">200 OK</code>.
          </p>
        </div>

        {httpStatus !== null && (
          <span
            className={`rounded border px-2.5 py-1 font-mono text-xs font-semibold ${
              httpStatus === 200
                ? "border-success-border bg-success-bg text-success-text"
                : httpStatus === 402
                  ? "border-warning-border bg-warning-bg text-warning-text"
                  : "border-danger-border bg-danger-bg text-danger-text"
            }`}
          >
            HTTP {httpStatus}
          </span>
        )}
      </div>

      <form onSubmit={handleRunRequest} className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="playground-text"
            className="block text-sm font-medium text-text"
          >
            Payload de entrada (<code className="font-mono text-xs">text</code>)
          </label>
          <textarea
            id="playground-text"
            rows={2}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-text"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-accent px-5 py-2 font-mono text-sm font-semibold text-accent-text transition-colors hover:bg-accent-hover disabled:opacity-60"
        >
          {isLoading ? "Enviando petición..." : "Ejecutar llamada HTTP 402"}
        </button>
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-md border border-danger-border bg-danger-bg p-3 text-sm text-danger-text"
        >
          {errorMessage}
        </div>
      )}

      {(challenge || rawJson) && (
        <div className="mt-5 grid gap-5 border-t border-border pt-5 lg:grid-cols-2">
          <div>
            <p className="mb-2 font-mono text-xs font-medium text-muted">
              RESPUESTA JSON CRUDA
            </p>
            <pre className="max-h-80 overflow-auto rounded-md border border-border bg-bg p-3.5 font-mono text-xs leading-relaxed text-text">
              <code>{rawJson ?? "{}"}</code>
            </pre>
          </div>

          {challenge && !unlocked && (
            <div className="flex flex-col justify-between rounded-md border border-border bg-surface-subtle p-4">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                <div className="flex h-40 w-40 shrink-0 items-center justify-center rounded border border-border-strong bg-white p-2">
                  {qrSvg ? (
                    <svg
                      role="img"
                      aria-label={`QR CoDi de prueba por ${formatMxnCents(challenge.amountCents)}`}
                      viewBox={`-4 -4 ${qrSvg.size + 8} ${qrSvg.size + 8}`}
                      width={144}
                      height={144}
                      shapeRendering="crispEdges"
                      className="h-36 w-36"
                    >
                      <rect
                        x={-4}
                        y={-4}
                        width={qrSvg.size + 8}
                        height={qrSvg.size + 8}
                        fill="#ffffff"
                      />
                      <path d={qrSvg.path} fill="#0f172a" />
                    </svg>
                  ) : (
                    <span className="text-center text-xs text-muted">QR CoDi</span>
                  )}
                </div>

                <div className="space-y-2 text-sm">
                  <p className="font-semibold tabular-nums text-text">
                    {formatMxnCents(challenge.amountCents)}
                  </p>
                  <p className="text-xs text-muted">
                    Escanea el QR o simula el pago para disparar el polling automático y
                    ver el payload <code className="font-mono">200 OK</code>.
                  </p>
                  <div className="flex flex-col gap-2 pt-1">
                    {safePayLink && (
                      <a
                        href={safePayLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[40px] items-center justify-center rounded border border-border-strong bg-surface px-3 text-xs font-semibold text-text no-underline hover:bg-bg"
                      >
                        Abrir enlace CoDi
                      </a>
                    )}
                    {challenge.provider === "pey_mock" && (
                      <button
                        type="button"
                        onClick={handleMockConfirm}
                        disabled={isConfirming}
                        className="inline-flex min-h-[40px] items-center justify-center rounded bg-accent px-3 text-xs font-semibold text-accent-text hover:bg-accent-hover disabled:opacity-60"
                      >
                        {isConfirming ? "Confirmando..." : "Simular pago ($2 MXN)"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {unlocked && (
            <div className="rounded-md border border-success-border bg-success-bg p-4 text-sm text-success-text">
              <p className="font-semibold">200 OK · Llamada API desbloqueada</p>
              {unlocked.claveRastreo && (
                <p className="mt-1 font-mono text-xs">
                  Clave de rastreo: {unlocked.claveRastreo}
                </p>
              )}
              <p className="mt-2 text-xs">
                El JSON completo ya se muestra en el panel izquierdo.
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
