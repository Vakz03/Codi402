import crypto from "node:crypto";
import type { FastifyInstance } from "fastify";
import {
  API_ROUTES,
  MockConfirmPaymentSchema,
  type CodiPayment,
} from "@codi402/shared";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { sendError, sendOk } from "../../lib/http.js";
import { signPaymentProof } from "../../lib/proof.js";
import { verifyStandardWebhookSignature } from "./pey.webhook.js";

export function buildPaymentProofIfPaid(payment: {
  id: string;
  status: string;
  purpose: string;
  resourceId: string | null;
  amountCents: number;
  proofNonce: string | null;
  proofExpiresAt: Date | null;
  resource?: { accessMode: "ONE_TIME" | "TIME_PASS" } | null;
}): string | null {
  if (payment.status !== "PAID") {
    return null;
  }
  if (!payment.proofNonce) return null;

  const accessMode = payment.resource?.accessMode ?? "ONE_TIME";
  const ttlSeconds = payment.proofExpiresAt
    ? Math.max(60, Math.floor((payment.proofExpiresAt.getTime() - Date.now()) / 1000))
    : 3600;

  return signPaymentProof(
    {
      paymentId: payment.id,
      nonce: payment.proofNonce,
      resourceId: payment.resourceId,
      accessMode,
      amountCents: payment.amountCents,
    },
    env.PROOF_SIGNING_SECRET,
    ttlSeconds,
  );
}

export function mapPaymentDto(payment: {
  id: string;
  purpose: "RESOURCE_UNLOCK";
  resourceId: string | null;
  status: "PENDING" | "PAID" | "EXPIRED" | "FAILED";
  amountCents: number;
  provider: string;
  peyTransactionId: string | null;
  qrPayload: string | null;
  paymentLinkUrl: string | null;
  claveRastreo: string | null;
  proofNonce: string | null;
  proofExpiresAt: Date | null;
  expiresAt: Date | null;
  paidAt: Date | null;
  createdAt: Date;
  resource?: { accessMode: "ONE_TIME" | "TIME_PASS" } | null;
}): CodiPayment {
  return {
    id: payment.id,
    purpose: payment.purpose,
    resourceId: payment.resourceId,
    status: payment.status,
    amountCents: payment.amountCents,
    currency: "MXN",
    provider: payment.provider === "pey_live" ? "pey_live" : "pey_mock",
    peyTransactionId: payment.peyTransactionId,
    qrPayload: payment.qrPayload,
    paymentLinkUrl: payment.paymentLinkUrl,
    claveRastreo: payment.claveRastreo,
    proofToken: buildPaymentProofIfPaid(payment),
    expiresAt: payment.expiresAt ? payment.expiresAt.toISOString() : null,
    paidAt: payment.paidAt ? payment.paidAt.toISOString() : null,
    createdAt: payment.createdAt.toISOString(),
  };
}

export function isPaymentExpired(
  payment: { status: string; expiresAt: Date | null },
  now = new Date(),
): boolean {
  return (
    payment.status === "PENDING" &&
    payment.expiresAt !== null &&
    payment.expiresAt <= now
  );
}

/**
 * Liquida un pago CoDi de forma idempotente:
 * emite proofNonce + proofExpiresAt e incrementa metricas del recurso.
 * No liquida cobros expirados o fallidos.
 */
export async function settlePaymentById(paymentId: string, claveRastreo: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.codiPayment.findUnique({
      where: { id: paymentId },
      include: { resource: true },
    });
    if (!existing) return null;
    if (
      existing.status === "PAID" ||
      existing.status === "EXPIRED" ||
      existing.status === "FAILED"
    ) {
      return existing;
    }

    const now = new Date();
    if (isPaymentExpired(existing, now)) {
      return tx.codiPayment.update({
        where: { id: existing.id },
        data: { status: "EXPIRED" },
        include: { resource: true },
      });
    }

    const durationHours = existing.resource?.passDurationHours ?? 24;
    const proofExpiresAt = new Date(now.getTime() + durationHours * 3600 * 1000);
    const proofNonce = crypto.randomBytes(16).toString("hex");

    if (existing.purpose === "RESOURCE_UNLOCK" && existing.resourceId) {
      await tx.resource.update({
        where: { id: existing.resourceId },
        data: {
          unlockCount: { increment: 1 },
          totalRevenueCents: { increment: existing.amountCents },
        },
      });
    }

    return tx.codiPayment.update({
      where: { id: existing.id },
      data: {
        status: "PAID",
        claveRastreo,
        paidAt: now,
        proofNonce,
        proofExpiresAt,
      },
      include: { resource: true },
    });
  });
}

export async function paymentsRoutes(app: FastifyInstance) {
  app.get<{ Params: { paymentId: string } }>(
    "/api/v1/payments/:paymentId",
    async (request, reply) => {
      const payment = await prisma.codiPayment.findUnique({
        where: { id: request.params.paymentId },
        include: { resource: true },
      });
      if (!payment) {
        return sendError(reply, 404, "NOT_FOUND", "Pago no encontrado");
      }

      if (isPaymentExpired(payment)) {
        const expired = await prisma.codiPayment.update({
          where: { id: payment.id },
          data: { status: "EXPIRED" },
          include: { resource: true },
        });
        return sendOk(reply, mapPaymentDto(expired));
      }

      return sendOk(reply, mapPaymentDto(payment));
    },
  );

  // Solo disponible en PEY_MODE=mock para desarrollo local y demos sin banco
  app.post<{ Params: { paymentId: string } }>(
    "/api/v1/payments/:paymentId/mock-confirm",
    async (request, reply) => {
      if (env.PEY_MODE !== "mock") {
        return sendError(
          reply,
          403,
          "FORBIDDEN",
          "mock-confirm solo esta habilitado en PEY_MODE=mock",
        );
      }

      const parsed = MockConfirmPaymentSchema.safeParse(request.body ?? {});
      if (!parsed.success) {
        return sendError(
          reply,
          400,
          "VALIDATION_ERROR",
          "Payload invalido",
          parsed.error.flatten(),
        );
      }

      const clave =
        parsed.data.claveRastreo ??
        `CODI402MOCK${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

      const settled = await settlePaymentById(request.params.paymentId, clave);
      if (!settled) {
        return sendError(reply, 404, "NOT_FOUND", "Pago no encontrado");
      }
      if (settled.status === "EXPIRED") {
        return sendError(
          reply,
          409,
          "PAYMENT_EXPIRED",
          "El cobro CoDi ya expiro; solicita un nuevo QR",
        );
      }

      return sendOk(reply, mapPaymentDto(settled));
    },
  );

  // Webhook real de pey.mx (SacoDePapas)
  app.post(API_ROUTES.webhooks.pey, async (request, reply) => {
    const rawBody = JSON.stringify(request.body ?? {});
    const webhookId = request.headers["webhook-id"] as string | undefined;
    const webhookTimestamp = request.headers["webhook-timestamp"] as
      | string
      | undefined;
    const webhookSignature = request.headers["webhook-signature"] as
      | string
      | undefined;

    if (env.PEY_MODE === "live") {
      const valid = verifyStandardWebhookSignature({
        rawBody,
        webhookId,
        webhookTimestamp,
        webhookSignature,
        secret: env.PEY_WEBHOOK_SECRET,
      });
      if (!valid) {
        return sendError(
          reply,
          401,
          "WEBHOOK_INVALID_SIGNATURE",
          "Firma de webhook pey invalida",
        );
      }
    }

    const body = (request.body ?? {}) as {
      event?: string;
      data?: {
        id?: string;
        transaction_id?: string;
        clave_de_rastreo?: string;
        claveRastreo?: string;
      };
    };

    const txId = body.data?.id ?? body.data?.transaction_id;
    if (!txId) {
      return sendOk(reply, { ignored: true });
    }

    const payment = await prisma.codiPayment.findUnique({
      where: { peyTransactionId: txId },
    });
    if (!payment) {
      return sendOk(reply, { ignored: true });
    }

    const clave =
      body.data?.clave_de_rastreo ??
      body.data?.claveRastreo ??
      `PEY-${txId.slice(-8)}`;

    await settlePaymentById(payment.id, clave);
    return sendOk(reply, { received: true, paymentId: payment.id });
  });
}
