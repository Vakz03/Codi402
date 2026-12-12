import type { AccessMode, PaymentStatus, ResourceType } from "@codi402/shared";

const mxnFormatterWhole = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const mxnFormatterDecimal = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "medium",
  timeStyle: "short",
});

/** Formatea centavos en MXN con precision automatica y etiqueta de moneda. */
export function formatMxnCents(cents: number, includeCode = true): string {
  const safe = Number.isFinite(cents) ? cents : 0;
  const formatted =
    safe % 100 === 0
      ? mxnFormatterWhole.format(safe / 100)
      : mxnFormatterDecimal.format(safe / 100);
  return includeCode ? `${formatted} MXN` : formatted;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "Sin fecha";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Fecha inválida";
  return dateTimeFormatter.format(date);
}

export function formatCountdownMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes == null || bytes < 0 || !Number.isFinite(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  ARTICLE: "Artículo",
  LINK: "Enlace privado",
  FILE: "Archivo descargable",
  API_ENDPOINT: "Endpoint API",
};

export const ACCESS_MODE_LABELS: Record<AccessMode, string> = {
  ONE_TIME: "Un solo uso",
  TIME_PASS: "Pase temporal",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Pendiente de pago",
  PAID: "Pagado",
  EXPIRED: "Expirado",
  FAILED: "Fallido",
};
