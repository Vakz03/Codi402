import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { PeyMockAdapter } from "./pey.mock.adapter.js";
import { PeyLiveAdapter } from "./pey.live.adapter.js";
import type { PeyAdapter } from "./pey.adapter.js";

export const STANDARD_WEBHOOK_TOLERANCE_SECONDS = 300; // ±5 min

export function getPeyAdapter(): PeyAdapter {
  if (env.PEY_MODE === "live") {
    return new PeyLiveAdapter();
  }
  return new PeyMockAdapter();
}

/**
 * Verificacion Standard Webhooks (webhook-id, webhook-timestamp, webhook-signature)
 * usada por pey.mx (https://docs.pey.mx).
 * Valida tolerancia de timestamp (±5 min por defecto) y firma HMAC-SHA256 v1
 * sobre los bytes exactos del cuerpo HTTP sin re-serializar.
 */
export function verifyStandardWebhookSignature(params: {
  rawBody: string | Buffer;
  webhookId?: string;
  webhookTimestamp?: string;
  webhookSignature?: string;
  secret: string;
  toleranceSeconds?: number;
  nowSeconds?: number;
}): boolean {
  const {
    rawBody,
    webhookId,
    webhookTimestamp,
    webhookSignature,
    secret,
    toleranceSeconds = STANDARD_WEBHOOK_TOLERANCE_SECONDS,
    nowSeconds = Math.floor(Date.now() / 1000),
  } = params;

  if (!webhookId || !webhookTimestamp || !webhookSignature || !secret) {
    return false;
  }

  if (!/^\d+$/.test(webhookTimestamp)) {
    return false;
  }
  const timestampSeconds = Number.parseInt(webhookTimestamp, 10);
  if (
    !Number.isSafeInteger(timestampSeconds) ||
    Math.abs(nowSeconds - timestampSeconds) > toleranceSeconds
  ) {
    return false;
  }

  const secretKey = secret.startsWith("whsec_")
    ? Buffer.from(secret.slice("whsec_".length), "base64")
    : Buffer.from(secret, "utf8");

  const rawBuffer = Buffer.isBuffer(rawBody)
    ? rawBody
    : Buffer.from(rawBody, "utf8");
  const prefix = Buffer.from(`${webhookId}.${webhookTimestamp}.`, "utf8");

  const expectedSig = crypto
    .createHmac("sha256", secretKey)
    .update(Buffer.concat([prefix, rawBuffer]))
    .digest("base64");

  const signatures = webhookSignature.trim().split(/\s+/);
  return signatures.some((entry) => {
    const commaIdx = entry.indexOf(",");
    if (commaIdx === -1) return false;
    const version = entry.slice(0, commaIdx);
    const sig = entry.slice(commaIdx + 1);
    if (version !== "v1" || !sig) return false;
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}

export type PeyWebhookAction =
  | { action: "settle"; txId: string; claveRastreo: string }
  | { action: "expire"; txId: string }
  | { action: "fail"; txId: string }
  | { action: "ignore" };

interface PeyWebhookPayload {
  type?: string;
  event?: string;
  status?: string;
  codiQrId?: string;
  paymentLinkId?: string;
  transactionId?: string;
  id?: string;
  clave_de_rastreo?: string;
  claveRastreo?: string;
  metadata?: {
    trackingKey?: string;
  };
  transactions?: Array<{ transactionId?: string }>;
  data?: {
    id?: string;
    codiQrId?: string;
    transaction_id?: string;
    transactionId?: string;
    status?: string;
    clave_de_rastreo?: string;
    claveRastreo?: string;
  };
}

/**
 * Clasifica eventos de webhook de pey.mx (docs.pey.mx):
 * - `codi.qr.payment_received` -> liquida pago por `codiQrId`
 * - `codi.pn.payment_received` -> liquida pago por `transactionId`
 * - `payment_link.status_updated` -> liquida solo si `status === "PAID"`
 *
 * shortcut: docs.pey.mx no publica nombres exactos de eventos de fallo/expiracion
 * de QR; tratamos tipos `*expired*` / `*failed*` / `*cancelled*` de forma segura
 * sin liquidar nunca como PAID.
 */
export function parsePeyWebhookEvent(payload: unknown): PeyWebhookAction {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { action: "ignore" };
  }

  const body = payload as PeyWebhookPayload;
  const eventType = (body.type ?? body.event ?? "").trim().toLowerCase();
  const status = (body.status ?? body.data?.status ?? "").trim().toUpperCase();

  const resolveTxId = (preferred?: string): string | undefined =>
    preferred ??
    body.codiQrId ??
    body.paymentLinkId ??
    body.transactionId ??
    body.id ??
    body.data?.codiQrId ??
    body.data?.id ??
    body.data?.transactionId ??
    body.data?.transaction_id;

  const resolveClave = (txId: string): string =>
    body.metadata?.trackingKey ??
    body.clave_de_rastreo ??
    body.claveRastreo ??
    body.data?.clave_de_rastreo ??
    body.data?.claveRastreo ??
    body.transactionId ??
    body.transactions?.[0]?.transactionId ??
    `PEY-${txId.slice(-8)}`;

  if (
    eventType === "codi.qr.payment_received" ||
    eventType === "codi.pn.payment_received"
  ) {
    const txId = resolveTxId(
      eventType === "codi.qr.payment_received"
        ? body.codiQrId
        : body.transactionId,
    );
    if (!txId) return { action: "ignore" };
    return { action: "settle", txId, claveRastreo: resolveClave(txId) };
  }

  if (eventType === "payment_link.status_updated") {
    const txId = resolveTxId(body.paymentLinkId);
    if (!txId) return { action: "ignore" };
    if (status === "PAID") {
      return { action: "settle", txId, claveRastreo: resolveClave(txId) };
    }
    if (status === "EXPIRED") {
      return { action: "expire", txId };
    }
    if (status === "FAILED" || status === "CANCELLED") {
      return { action: "fail", txId };
    }
    return { action: "ignore" };
  }

  if (eventType.includes("expired") || status === "EXPIRED") {
    const txId = resolveTxId();
    return txId ? { action: "expire", txId } : { action: "ignore" };
  }

  if (
    eventType.includes("failed") ||
    eventType.includes("cancelled") ||
    eventType.includes("canceled") ||
    status === "FAILED" ||
    status === "CANCELLED"
  ) {
    const txId = resolveTxId();
    return txId ? { action: "fail", txId } : { action: "ignore" };
  }

  return { action: "ignore" };
}
