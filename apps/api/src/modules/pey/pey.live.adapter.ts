import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { PeyProviderError } from "../../lib/errors.js";
import type {
  CreatePeyChargeInput,
  CreatePeyChargeResult,
  PeyAdapter,
} from "./pey.adapter.js";

const DEFAULT_EXPIRATION_SECONDS = 900; // 15 min

/**
 * pey.mx requiere `numRef` de 1 a 7 digitos (`^[0-9]{1,7}$`).
 */
export function toPeyNumRef(reference: string): string {
  if (/^[0-9]{1,7}$/.test(reference)) {
    return reference;
  }
  const hash = crypto.createHash("sha256").update(reference).digest();
  return String(hash.readUInt32BE(0) % 10_000_000).padStart(7, "0");
}

/**
 * Adaptador real contra el API de pey.mx (SacoDePapas).
 * Referencia oficial: https://docs.pey.mx (POST /codi/qr).
 */
export class PeyLiveAdapter implements PeyAdapter {
  async createCodiCharge(
    input: CreatePeyChargeInput,
  ): Promise<CreatePeyChargeResult> {
    if (!env.PEY_API_KEY) {
      throw new PeyProviderError("PEY_API_KEY no configurado para PEY_MODE=live");
    }

    const baseUrl = env.PEY_API_BASE_URL.replace(/\/+$/, "");
    // shortcut: docs.pey.mx separa QR (`POST /codi/qr`) de Push (`POST /codi/pn`);
    // diferimos notificaciones push por `payerPhone` y generamos siempre QR CoDi.
    const requestPayload = {
      amount: Number((input.amountCents / 100).toFixed(2)),
      concept: input.concept.slice(0, 40),
      expiration: DEFAULT_EXPIRATION_SECONDS,
      numRef: toPeyNumRef(input.reference),
    };

    let res: Response;
    try {
      res = await fetch(`${baseUrl}/codi/qr`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${env.PEY_API_KEY}`,
        },
        body: JSON.stringify(requestPayload),
        signal: AbortSignal.timeout(10_000),
      });
    } catch (err) {
      throw new PeyProviderError(
        "Tiempo de espera agotado o error de red con pey.mx",
        { cause: err },
      );
    }

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new PeyProviderError(
        "No fue posible generar el cobro CoDi con pey.mx",
        { upstreamStatus: res.status, upstreamBody: text },
      );
    }

    let data: {
      id?: string;
      codiQrId?: string;
      transaction_id?: string;
      qrString?: string;
      qrImage?: string;
      qr_payload?: string;
      qr_code?: string;
      paymentLink?: string;
      payment_link?: string;
      expiresAt?: string;
      expires_at?: string;
    };
    try {
      const parsed: unknown = await res.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Payload JSON no es un objeto");
      }
      data = parsed as typeof data;
    } catch (err) {
      throw new PeyProviderError("Respuesta invalida de pey.mx", {
        upstreamStatus: res.status,
        cause: err,
      });
    }

    const expiresAtRaw = data.expiresAt ?? data.expires_at;
    return {
      provider: "pey_live",
      peyTransactionId:
        data.id ?? data.codiQrId ?? data.transaction_id ?? input.reference,
      qrPayload: data.qrString ?? data.qr_payload ?? data.qr_code ?? "",
      paymentLinkUrl: data.paymentLink ?? data.payment_link ?? null,
      expiresAt: expiresAtRaw
        ? new Date(expiresAtRaw)
        : new Date(Date.now() + DEFAULT_EXPIRATION_SECONDS * 1000),
      rawPayload: data,
    };
  }
}
