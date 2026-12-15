"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  Http402Challenge,
  PublicResourcePreview,
  UnlockedResourcePayload,
} from "@codi402/shared";
import { apiClient, getPublicCoverUrl } from "@/lib/api-client";
import {
  ACCESS_MODE_LABELS,
  RESOURCE_TYPE_LABELS,
  formatBytes,
  formatMxnCents,
} from "@/lib/format";
import {
  clearStoredProofToken,
  getStoredProofToken,
  normalizeUiError,
  safeExternalUrl,
  setStoredProofToken,
} from "@/lib/security";
import { QrCoDiCard } from "./QrCoDiCard";
import { UnlockedContentView } from "./UnlockedContentView";

type PaywallPhase =
  | "preview"
  | "requesting"
  | "awaiting_payment"
  | "expired"
  | "sold_out"
  | "unlocked";

interface PaywallClientProps {
  slug: string;
  initialPreview: PublicResourcePreview | null;
  initialFetchError: string | null;
}

const POLL_INTERVAL_MS = 2500;

export function PaywallClient({
  slug,
  initialPreview,
  initialFetchError,
}: PaywallClientProps) {
  const [preview, setPreview] = useState<PublicResourcePreview | null>(
    initialPreview,
  );
  const [fetchError, setFetchError] = useState<string | null>(initialFetchError);
  const [isRetryingPreview, setIsRetryingPreview] = useState(false);

  const [phase, setPhase] = useState<PaywallPhase>(() =>
    initialPreview?.remainingUnlocks === 0 ? "sold_out" : "preview",
  );
  const [payerPhone, setPayerPhone] = useState("");
  const [apiTextInput, setApiTextInput] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [liveStatusMessage, setLiveStatusMessage] = useState("");

  const [challenge, setChallenge] = useState<Http402Challenge["challenge"] | null>(
    null,
  );
  const [unlockedPayload, setUnlockedPayload] =
    useState<UnlockedResourcePayload | null>(null);
  const [activeProofToken, setActiveProofToken] = useState<string | null>(null);
  const [isConfirmingMock, setIsConfirmingMock] = useState(false);
  const [isPolling, setIsPolling] = useState(false);

  const autoCheckedRef = useRef(false);
  const unlockingProofRef = useRef<string | null>(null);
  const apiTextRef = useRef(apiTextInput);
  apiTextRef.current = apiTextInput;

  const completeUnlockWithProof = useCallback(
    async (proofToken: string, textParam?: string) => {
      if (unlockingProofRef.current === proofToken) return false;
      unlockingProofRef.current = proofToken;
      try {
        const res = await apiClient.gate.access(slug, {
          proofToken,
          text: textParam,
        });

        if (res.status === 200 && "data" in res) {
          if (res.data.accessMode === "TIME_PASS") {
            setStoredProofToken(slug, proofToken, res.data.expiresAt);
          } else {
            clearStoredProofToken(slug);
          }
          setActiveProofToken(proofToken);
          setUnlockedPayload(res.data);
          setChallenge(null);
          setPhase("unlocked");
          setActionError(null);
          setLiveStatusMessage("Pago confirmado. Recurso desbloqueado.");
          return true;
        }

        if (res.status === 410) {
          setPhase("sold_out");
          setChallenge(null);
          return false;
        }

        if (res.status === 401 || res.status === 403 || res.status === 402) {
          clearStoredProofToken(slug);
          if ("error" in res) {
            setActionError(normalizeUiError(res.error.message));
          }
        }
        return false;
      } finally {
        if (unlockingProofRef.current === proofToken) {
          unlockingProofRef.current = null;
        }
      }
    },
    [slug],
  );

  useEffect(() => {
    if (autoCheckedRef.current) return;
    if (!preview || preview.accessMode !== "TIME_PASS") return;
    if (preview.remainingUnlocks === 0) return;

    const savedProof = getStoredProofToken(slug);
    if (!savedProof) return;

    autoCheckedRef.current = true;
    setPhase("requesting");
    setLiveStatusMessage("Verificando pase temporal guardado...");
    void completeUnlockWithProof(savedProof)
      .then((ok) => {
        if (!ok) {
          setPhase("preview");
          setLiveStatusMessage("");
        }
      })
      .catch(() => {
        setPhase("preview");
        setLiveStatusMessage("");
      });
  }, [completeUnlockWithProof, preview, slug]);

  useEffect(() => {
    if (phase !== "awaiting_payment" || !challenge) {
      setIsPolling(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setIsPolling(true);

    const pollOnce = async () => {
      if (cancelled) return;
      try {
        const res = await apiClient.payments.getById(challenge.paymentId);
        if (cancelled || controller.signal.aborted) return;

        if (!res.ok) {
          if (res.error.code === "NOT_FOUND") {
            setActionError("No se encontró la orden de pago en el servidor.");
          }
          return;
        }

        const payment = res.data;
        if (payment.status === "PAID" && payment.proofToken) {
          cancelled = true;
          setIsPolling(false);
          await completeUnlockWithProof(
            payment.proofToken,
            apiTextRef.current.trim() || undefined,
          );
          return;
        }

        if (payment.status === "EXPIRED") {
          cancelled = true;
          setIsPolling(false);
          setPhase("expired");
          setLiveStatusMessage("El código QR CoDi expiró. Genera uno nuevo.");
          return;
        }

        if (payment.status === "FAILED") {
          cancelled = true;
          setIsPolling(false);
          setPhase("preview");
          setActionError("El banco rechazó o canceló el cobro CoDi. Intenta de nuevo.");
        }
      } catch {
        // Reintentar en siguiente ciclo
      }
    };

    const intervalId = window.setInterval(() => {
      void pollOnce();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      controller.abort();
      window.clearInterval(intervalId);
      setIsPolling(false);
    };
  }, [challenge, completeUnlockWithProof, phase]);

  async function handleRetryPreview() {
    setIsRetryingPreview(true);
    setFetchError(null);
    try {
      const res = await apiClient.resources.getPublicPreview(slug);
      if (res.ok) {
        setPreview(res.data);
        setPhase(res.data.remainingUnlocks === 0 ? "sold_out" : "preview");
      } else {
        setFetchError(normalizeUiError(res.error.message, "Recurso no disponible."));
      }
    } catch {
      setFetchError(
        "No hay conexión con la API en este momento. Verifica que el backend esté activo.",
      );
    } finally {
      setIsRetryingPreview(false);
    }
  }

  async function handleRequestChallenge(e?: React.FormEvent) {
    e?.preventDefault();
    setPhoneError(null);
    setActionError(null);

    const cleanedPhone = payerPhone.replace(/\s+/g, "");
    if (cleanedPhone && !/^\d{10}$/.test(cleanedPhone)) {
      setPhoneError("Ingresa un número celular de 10 dígitos en México o déjalo vacío.");
      return;
    }

    setPhase("requesting");
    setLiveStatusMessage("Generando solicitud de pago HTTP 402...");

    try {
      const savedProof =
        preview?.accessMode === "TIME_PASS" ? getStoredProofToken(slug) : null;
      const res = await apiClient.gate.access(slug, {
        proofToken: savedProof ?? undefined,
        payerPhone: cleanedPhone || undefined,
        text: apiTextInput.trim() || undefined,
      });

      if (res.status === 200 && "data" in res) {
        setUnlockedPayload(res.data);
        setPhase("unlocked");
        setLiveStatusMessage("Recurso desbloqueado.");
        return;
      }

      if (res.status === 402 && "challenge" in res) {
        setChallenge(res.challenge.challenge);
        setPhase("awaiting_payment");
        setLiveStatusMessage("Código QR CoDi listo para pagar.");
        return;
      }

      if (res.status === 410) {
        setPhase("sold_out");
        setLiveStatusMessage("Cupo agotado para este recurso.");
        return;
      }

      if ("error" in res) {
        if (
          res.error.code === "PROOF_INVALID" ||
          res.error.code === "PROOF_ALREADY_USED" ||
          res.error.code === "PAYMENT_EXPIRED"
        ) {
          clearStoredProofToken(slug);
        }
        setActionError(normalizeUiError(res.error.message));
      } else {
        setActionError("No se pudo iniciar el cobro CoDi.");
      }
      setPhase("preview");
    } catch {
      setActionError(
        "No se pudo conectar con la API de pagos. Verifica tu conexión o intenta nuevamente.",
      );
      setPhase("preview");
    }
  }

  async function handleMockConfirm() {
    if (!challenge) return;
    setIsConfirmingMock(true);
    setActionError(null);
    try {
      const res = await apiClient.payments.mockConfirm(challenge.paymentId);
      if (!res.ok) {
        if (res.error.code === "PAYMENT_EXPIRED") {
          setPhase("expired");
        } else {
          setActionError(normalizeUiError(res.error.message));
        }
        return;
      }
      if (res.data.status === "PAID" && res.data.proofToken) {
        await completeUnlockWithProof(
          res.data.proofToken,
          apiTextInput.trim() || undefined,
        );
      }
    } catch {
      setActionError("No fue posible confirmar el pago simulado.");
    } finally {
      setIsConfirmingMock(false);
    }
  }

  const handleQrExpired = useCallback(() => {
    setPhase((prev) => (prev === "awaiting_payment" ? "expired" : prev));
    setLiveStatusMessage("La solicitud CoDi expiró. Puedes generar un nuevo código QR.");
  }, []);

  if (fetchError || !preview) {
    return (
      <section
        aria-live="polite"
        className="mx-auto max-w-xl rounded-lg border border-border bg-surface p-6"
      >
        <p className="font-mono text-xs text-muted">HTTP 402 GATEWAY</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-text">
          Recurso no disponible
        </h1>
        <p className="mt-2 text-sm text-muted">
          {fetchError ?? "El recurso solicitado no existe o fue desactivado por su creador."}
        </p>
        <div className="mt-5">
          <button
            type="button"
            onClick={handleRetryPreview}
            disabled={isRetryingPreview}
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-text hover:bg-accent-hover disabled:opacity-60"
          >
            {isRetryingPreview ? "Reintentando..." : "Reintentar conexión"}
          </button>
        </div>
      </section>
    );
  }

  return (
    <div
      className={
        phase === "unlocked"
          ? "mx-auto max-w-3xl space-y-6"
          : "grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start"
      }
    >
      {/* Region viva accesible para cambios de estado */}
      <div className="sr-only" aria-live="polite">
        {liveStatusMessage}
      </div>

      {/* Columna editorial izquierda: Ficha y vista previa o contenido desbloqueado */}
      <div className="space-y-6">
        <section className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium text-accent uppercase">
              {RESOURCE_TYPE_LABELS[preview.type]}
            </span>
            <span className="text-border-strong" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-muted">Por {preview.creatorName}</span>
            <span className="ml-auto rounded border border-border bg-surface px-2.5 py-0.5 font-mono text-[11px] text-text">
              {ACCESS_MODE_LABELS[preview.accessMode]}
              {preview.accessMode === "TIME_PASS"
                ? ` (${preview.passDurationHours}h)`
                : ""}
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-text sm:text-3xl">
            {preview.title}
          </h1>

          {preview.description && (
            <p className="text-sm leading-relaxed text-muted sm:text-base">
              {preview.description}
            </p>
          )}

          {/* Tira de ficha tecnica */}
          <dl className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface sm:grid-cols-3 sm:divide-y-0">
            <div className="p-3.5">
              <dt className="text-xs text-muted">Precio único</dt>
              <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-text">
                {formatMxnCents(preview.priceCents)}
              </dd>
            </div>
            <div className="p-3.5">
              <dt className="text-xs text-muted">Comisión</dt>
              <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-accent">
                0% CoDi
              </dd>
            </div>
            {preview.maxUnlocks !== null ? (
              <div className="col-span-2 p-3.5 sm:col-span-1">
                <dt className="text-xs text-muted">Cupos restantes</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-text">
                  {preview.remainingUnlocks ?? 0} / {preview.maxUnlocks}
                </dd>
              </div>
            ) : (
              <div className="col-span-2 p-3.5 sm:col-span-1">
                <dt className="text-xs text-muted">Disponibilidad</dt>
                <dd className="mt-0.5 font-mono text-sm font-medium text-text">
                  Acceso abierto
                </dd>
              </div>
            )}
          </dl>

          {preview.type === "FILE" && preview.fileName && (
            <div className="rounded-md border border-border bg-surface px-4 py-3 text-xs">
              <span className="text-muted">Archivo incluido: </span>
              <span className="font-mono font-medium text-text">
                {preview.fileName} ({formatBytes(preview.fileSizeBytes)})
              </span>
            </div>
          )}
        </section>

        {phase !== "unlocked" &&
          (preview.hasPreviewImage || safeExternalUrl(preview.previewImageUrl)) && (
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <img
              src={
                preview.hasPreviewImage
                  ? getPublicCoverUrl(preview.slug)
                  : (safeExternalUrl(preview.previewImageUrl) ?? undefined)
              }
              alt={`Portada de ${preview.title}`}
              className="max-h-72 w-full object-cover"
            />
          </div>
        )}

        {preview.previewText && phase !== "unlocked" && (
          <section
            aria-label="Vista previa gratuita"
            className="border-l-2 border-accent bg-surface py-3 pl-4 pr-4"
          >
            <p className="font-mono text-[11px] font-medium text-muted uppercase">
              Vista previa gratuita
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-text">
              {preview.previewText}
            </p>
          </section>
        )}

        {phase === "unlocked" && unlockedPayload && (
          <UnlockedContentView
            payload={unlockedPayload}
            recoveryToken={activeProofToken}
          />
        )}
      </div>

      {/* Columna derecha fija: Checkout CoDi / Estado de cobro */}
      {phase !== "unlocked" && (
        <aside aria-label="Módulo de pago CoDi" className="space-y-4 lg:sticky lg:top-6">
          {actionError && (
            <div
              role="alert"
              className="rounded-md border border-danger-border bg-danger-bg p-4 text-sm text-danger-text"
            >
              {actionError}
            </div>
          )}

          {phase === "sold_out" && (
            <section
              aria-labelledby="sold-out-heading"
              className="rounded-lg border border-danger-border bg-danger-bg p-6"
            >
              <p className="font-mono text-xs font-semibold text-danger-text">
                HTTP 410 · SOLD_OUT
              </p>
              <h2
                id="sold-out-heading"
                className="mt-1 text-lg font-semibold text-danger-text"
              >
                Cupos agotados
              </h2>
              <p className="mt-1.5 text-sm text-danger-text">
                Este recurso alcanzó el límite máximo de desbloqueos configurado por su
                creador.
              </p>
            </section>
          )}

          {(phase === "preview" || phase === "requesting") && (
            <section
              aria-labelledby="pay-form-heading"
              className="overflow-hidden rounded-lg border border-border bg-surface"
            >
              <div className="flex items-center justify-between border-b border-border bg-surface-subtle px-5 py-3.5">
                <h2 id="pay-form-heading" className="text-sm font-semibold text-text">
                  Desbloquear con CoDi
                </h2>
                <span className="font-mono text-sm font-semibold tabular-nums text-text">
                  {formatMxnCents(preview.priceCents)}
                </span>
              </div>

              <form
                onSubmit={handleRequestChallenge}
                className="space-y-4 p-5"
                noValidate
              >
                <p className="text-xs leading-relaxed text-muted">
                  Sin crear cuenta ni suscripciones. Paga directo desde tu app bancaria en
                  segundos.
                </p>

                {preview.type === "API_ENDPOINT" && (
                  <div>
                    <label
                      htmlFor="api-input-text"
                      className="block text-sm font-medium text-text"
                    >
                      Texto de entrada para el endpoint (opcional)
                    </label>
                    <textarea
                      id="api-input-text"
                      rows={3}
                      value={apiTextInput}
                      onChange={(e) => setApiTextInput(e.target.value)}
                      placeholder="Pega el texto o reporte que deseas procesar..."
                      className="mt-1.5 w-full rounded-md border border-border-strong bg-surface px-3 py-2 text-sm text-text placeholder:text-muted"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="payer-phone"
                    className="block text-sm font-medium text-text"
                  >
                    Celular CoDi para notificación push (opcional)
                  </label>
                  <input
                    id="payer-phone"
                    name="payerPhone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    value={payerPhone}
                    onChange={(e) => {
                      setPayerPhone(e.target.value.replace(/[^\d]/g, ""));
                      if (phoneError) setPhoneError(null);
                    }}
                    aria-describedby="payer-phone-help payer-phone-error"
                    placeholder="5512345678"
                    className="mt-1.5 min-h-[44px] w-full rounded-md border border-border-strong bg-surface px-3 py-2 font-mono text-sm text-text placeholder:text-muted"
                  />
                  <p id="payer-phone-help" className="mt-1 text-xs text-muted">
                    10 dígitos en México. Si lo dejas vacío, podrás escanear el código QR
                    directamente.
                  </p>
                  {phoneError && (
                    <p
                      id="payer-phone-error"
                      role="alert"
                      className="mt-1 text-xs font-medium text-danger-text"
                    >
                      {phoneError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={phase === "requesting"}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {phase === "requesting"
                    ? "Generando cobro CoDi..."
                    : `Pagar ${formatMxnCents(preview.priceCents)} con CoDi`}
                </button>
              </form>
            </section>
          )}

          {phase === "awaiting_payment" && challenge && (
            <QrCoDiCard
              challenge={challenge}
              onExpired={handleQrExpired}
              onMockConfirm={handleMockConfirm}
              isConfirmingMock={isConfirmingMock}
              isPolling={isPolling}
            />
          )}

          {phase === "expired" && (
            <section
              aria-labelledby="expired-heading"
              className="rounded-lg border border-warning-border bg-warning-bg p-5"
            >
              <p className="font-mono text-xs font-semibold text-warning-text">
                PAYMENT_EXPIRED
              </p>
              <h2
                id="expired-heading"
                className="mt-1 text-base font-semibold text-warning-text"
              >
                La solicitud CoDi expiró
              </h2>
              <p className="mt-1 text-sm text-warning-text">
                Por seguridad, los códigos QR CoDi tienen vigencia limitada. No se realizó
                ningún cargo si no confirmaste en tu banco.
              </p>
              <button
                type="button"
                onClick={() => void handleRequestChallenge()}
                className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-text hover:bg-accent-hover"
              >
                Generar nuevo QR CoDi
              </button>
            </section>
          )}
        </aside>
      )}
    </div>
  );
}
