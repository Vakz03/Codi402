import crypto from "node:crypto";
import type {
  CreatePeyChargeInput,
  CreatePeyChargeResult,
  PeyAdapter,
} from "./pey.adapter.js";

/**
 * Adaptador mock local para desarrollo y pruebas rapidas sin banco real.
 * Se confirma llamando POST /api/v1/payments/:paymentId/mock-confirm.
 */
export class PeyMockAdapter implements PeyAdapter {
  async createCodiCharge(
    input: CreatePeyChargeInput,
  ): Promise<CreatePeyChargeResult> {
    const txId = `pey_mock_${crypto.randomBytes(8).toString("hex")}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    const amountMxn = (input.amountCents / 100).toFixed(2);

    const qrPayload = JSON.stringify({
      typ: "CODI_MOCK",
      ref: input.reference,
      amt: amountMxn,
      ccy: "MXN",
      concept: input.concept.slice(0, 40),
      txId,
    });

    return {
      provider: "pey_mock",
      peyTransactionId: txId,
      qrPayload,
      paymentLinkUrl: `https://pey.mx/mock/${txId}`,
      expiresAt,
      rawPayload: { mock: true, input },
    };
  }
}
