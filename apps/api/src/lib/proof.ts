import jwt from "jsonwebtoken";
import type { AccessMode } from "@codi402/shared";

export interface PaymentProofPayload {
  paymentId: string;
  nonce: string;
  resourceId: string | null;
  accessMode: AccessMode;
  amountCents: number;
}

export function signPaymentProof(
  payload: PaymentProofPayload,
  secret: string,
  expiresInSeconds: number,
): string {
  return jwt.sign(payload, secret, {
    algorithm: "HS256",
    expiresIn: expiresInSeconds,
    issuer: "codi402",
  });
}

export function verifyPaymentProof(
  token: string,
  secret: string,
): PaymentProofPayload | null {
  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"],
      issuer: "codi402",
    });
    if (typeof decoded !== "object" || decoded === null) return null;
    const data = decoded as Partial<PaymentProofPayload>;
    if (!data.paymentId || !data.nonce || !data.accessMode || !data.amountCents) {
      return null;
    }
    return {
      paymentId: data.paymentId,
      nonce: data.nonce,
      resourceId: data.resourceId ?? null,
      accessMode: data.accessMode,
      amountCents: data.amountCents,
    };
  } catch {
    return null;
  }
}
