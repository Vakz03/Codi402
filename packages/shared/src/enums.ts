import { z } from "zod";

export const ResourceTypeSchema = z.enum([
  "ARTICLE",
  "LINK",
  "FILE",
  "API_ENDPOINT",
]);
export type ResourceType = z.infer<typeof ResourceTypeSchema>;

export const AccessModeSchema = z.enum([
  "ONE_TIME",
  "TIME_PASS",
]);
export type AccessMode = z.infer<typeof AccessModeSchema>;

export const PaymentStatusSchema = z.enum([
  "PENDING",
  "PAID",
  "EXPIRED",
  "FAILED",
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const PaymentPurposeSchema = z.enum(["RESOURCE_UNLOCK"]);
export type PaymentPurpose = z.infer<typeof PaymentPurposeSchema>;

export const ErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "PAYMENT_REQUIRED",
  "PAYMENT_EXPIRED",
  "PROOF_INVALID",
  "PROOF_ALREADY_USED",
  "SOLD_OUT",
  "PEY_PROVIDER_ERROR",
  "WEBHOOK_INVALID_SIGNATURE",
  "FILE_TOO_LARGE",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
]);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

// Headers canonicos del protocolo HTTP 402 de Codi402
export const CODI402_HEADERS = {
  paymentProof: "x-payment-proof",
  challengeId: "x-payment-challenge",
  wwwAuthenticate: "www-authenticate",
} as const;
