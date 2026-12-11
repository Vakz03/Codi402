import { z } from "zod";
import {
  AccessModeSchema,
  PaymentPurposeSchema,
  PaymentStatusSchema,
  ResourceTypeSchema,
} from "./enums.js";

export const CodiPaymentSchema = z.object({
  id: z.string(),
  purpose: PaymentPurposeSchema,
  resourceId: z.string().nullable(),
  status: PaymentStatusSchema,
  amountCents: z.number().int().positive(),
  currency: z.literal("MXN"),
  provider: z.enum(["pey_live", "pey_mock"]),
  peyTransactionId: z.string().nullable(),
  qrPayload: z.string().nullable(),
  paymentLinkUrl: z.string().url().nullable(),
  claveRastreo: z.string().nullable(),
  // Cuando status === "PAID", incluye el token firmado listo para desbloquear
  proofToken: z.string().nullable(),
  expiresAt: z.string().datetime().nullable(),
  paidAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type CodiPayment = z.infer<typeof CodiPaymentSchema>;

// Cuerpo canonico devuelto en respuestas HTTP 402 Payment Required
export const Http402ChallengeSchema = z.object({
  ok: z.literal(false),
  protocol: z.literal("codi402/v1"),
  error: z.object({
    code: z.literal("PAYMENT_REQUIRED"),
    message: z.string(),
  }),
  challenge: z.object({
    paymentId: z.string(),
    resourceSlug: z.string().nullable(),
    title: z.string(),
    amountCents: z.number().int().positive(),
    currency: z.literal("MXN"),
    accessMode: AccessModeSchema,
    passDurationHours: z.number().int().nullable(),
    provider: z.enum(["pey_live", "pey_mock"]),
    qrPayload: z.string().nullable(),
    paymentLinkUrl: z.string().url().nullable(),
    pollUrl: z.string(),
    expiresAt: z.string().datetime().nullable(),
  }),
});
export type Http402Challenge = z.infer<typeof Http402ChallengeSchema>;

export const UnlockedResourcePayloadSchema = z.object({
  resourceId: z.string(),
  slug: z.string(),
  title: z.string(),
  type: ResourceTypeSchema,
  accessMode: AccessModeSchema,
  unlockedAt: z.string().datetime(),
  expiresAt: z.string().datetime().nullable(),
  claveRastreo: z.string().nullable(),
  contentMarkdown: z.string().nullable(),
  targetUrl: z.string().nullable(),
  fileName: z.string().nullable(),
  fileMimeType: z.string().nullable(),
  fileDownloadBase64: z.string().nullable(),
  apiResult: z.unknown().optional(),
});
export type UnlockedResourcePayload = z.infer<typeof UnlockedResourcePayloadSchema>;

export const MockConfirmPaymentSchema = z.object({
  claveRastreo: z.string().trim().min(4).max(64).optional(),
});
export type MockConfirmPaymentInput = z.infer<typeof MockConfirmPaymentSchema>;
