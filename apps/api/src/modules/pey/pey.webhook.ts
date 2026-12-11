import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { PeyMockAdapter } from "./pey.mock.adapter.js";
import { PeyLiveAdapter } from "./pey.live.adapter.js";
import type { PeyAdapter } from "./pey.adapter.js";

export function getPeyAdapter(): PeyAdapter {
  if (env.PEY_MODE === "live") {
    return new PeyLiveAdapter();
  }
  return new PeyMockAdapter();
}

/**
 * Verificacion Standard Webhooks (webhook-id, webhook-timestamp, webhook-signature)
 * usada por pey.mx. SacoDePapas debe validar contra el formato exacto de docs.pey.mx.
 */
export function verifyStandardWebhookSignature(params: {
  rawBody: string;
  webhookId?: string;
  webhookTimestamp?: string;
  webhookSignature?: string;
  secret: string;
}): boolean {
  const { rawBody, webhookId, webhookTimestamp, webhookSignature, secret } =
    params;
  if (!webhookId || !webhookTimestamp || !webhookSignature || !secret) {
    return false;
  }

  const secretKey = secret.startsWith("whsec_")
    ? Buffer.from(secret.slice("whsec_".length), "base64")
    : Buffer.from(secret, "utf8");

  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const expectedSig = crypto
    .createHmac("sha256", secretKey)
    .update(signedContent)
    .digest("base64");

  const signatures = webhookSignature.split(" ");
  return signatures.some((entry) => {
    const [, sig] = entry.split(",");
    if (!sig) return false;
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}
