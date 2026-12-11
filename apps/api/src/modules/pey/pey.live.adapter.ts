import { env } from "../../config/env.js";
import type {
  CreatePeyChargeInput,
  CreatePeyChargeResult,
  PeyAdapter,
} from "./pey.adapter.js";

/**
 * Adaptador real contra el API de pey.mx (SacoDePapas).
 * Referencia oficial: https://docs.pey.mx
 */
export class PeyLiveAdapter implements PeyAdapter {
  async createCodiCharge(
    input: CreatePeyChargeInput,
  ): Promise<CreatePeyChargeResult> {
    if (!env.PEY_API_KEY) {
      throw new Error("PEY_API_KEY no configurado para PEY_MODE=live");
    }

    const res = await fetch(`${env.PEY_API_BASE_URL}/v1/codi/charges`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.PEY_API_KEY}`,
      },
      body: JSON.stringify({
        amount: Number((input.amountCents / 100).toFixed(2)),
        concept: input.concept.slice(0, 40),
        reference: input.reference,
        ...(input.payerPhone ? { phone: input.payerPhone } : {}),
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Error API pey (${res.status}): ${text}`);
    }

    const data = (await res.json()) as {
      id?: string;
      transaction_id?: string;
      qr_payload?: string;
      qr_code?: string;
      payment_link?: string;
      expires_at?: string;
    };

    return {
      provider: "pey_live",
      peyTransactionId: data.id ?? data.transaction_id ?? input.reference,
      qrPayload: data.qr_payload ?? data.qr_code ?? "",
      paymentLinkUrl: data.payment_link ?? null,
      expiresAt: data.expires_at
        ? new Date(data.expires_at)
        : new Date(Date.now() + 15 * 60 * 1000),
      rawPayload: data,
    };
  }
}
