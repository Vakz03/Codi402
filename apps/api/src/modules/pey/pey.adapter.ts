export interface CreatePeyChargeInput {
  amountCents: number;
  concept: string;
  reference: string;
  payerPhone?: string;
}

export interface CreatePeyChargeResult {
  provider: "pey_live" | "pey_mock";
  peyTransactionId: string;
  qrPayload: string;
  paymentLinkUrl: string | null;
  expiresAt: Date;
  rawPayload: unknown;
}

export interface PeyAdapter {
  createCodiCharge(input: CreatePeyChargeInput): Promise<CreatePeyChargeResult>;
}
