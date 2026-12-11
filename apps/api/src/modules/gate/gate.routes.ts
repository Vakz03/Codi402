import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  API_ROUTES,
  CODI402_HEADERS,
  type Http402Challenge,
  type UnlockedResourcePayload,
} from "@codi402/shared";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { sendError, sendOk } from "../../lib/http.js";
import { verifyPaymentProof } from "../../lib/proof.js";
import { getPeyAdapter } from "../pey/pey.webhook.js";

function readHeader(request: FastifyRequest, key: string): string | undefined {
  const raw = request.headers[key];
  if (Array.isArray(raw)) return raw[0];
  return raw;
}

async function sendHttp402Challenge(
  reply: FastifyReply,
  resource: {
    id: string;
    creatorId: string;
    slug: string;
    title: string;
    priceCents: number;
    accessMode: "ONE_TIME" | "TIME_PASS";
    passDurationHours: number;
  },
  payerPhone?: string,
) {
  const pey = getPeyAdapter();
  const charge = await pey.createCodiCharge({
    amountCents: resource.priceCents,
    concept: `Codi402: ${resource.title}`,
    reference: `res_${resource.slug}_${Date.now()}`,
    payerPhone,
  });

  const payment = await prisma.codiPayment.create({
    data: {
      creatorId: resource.creatorId,
      purpose: "RESOURCE_UNLOCK",
      resourceId: resource.id,
      status: "PENDING",
      amountCents: resource.priceCents,
      provider: charge.provider,
      peyTransactionId: charge.peyTransactionId,
      qrPayload: charge.qrPayload,
      paymentLinkUrl: charge.paymentLinkUrl,
      rawPayload: charge.rawPayload as object,
      expiresAt: charge.expiresAt,
    },
  });

  const body: Http402Challenge = {
    ok: false,
    protocol: "codi402/v1",
    error: {
      code: "PAYMENT_REQUIRED",
      message: `Se requiere micropago de $${(resource.priceCents / 100).toFixed(2)} MXN via CoDi para desbloquear este recurso`,
    },
    challenge: {
      paymentId: payment.id,
      resourceSlug: resource.slug,
      title: resource.title,
      amountCents: payment.amountCents,
      currency: "MXN",
      accessMode: resource.accessMode,
      passDurationHours:
        resource.accessMode === "TIME_PASS" ? resource.passDurationHours : null,
      provider: charge.provider,
      qrPayload: payment.qrPayload,
      paymentLinkUrl: payment.paymentLinkUrl,
      pollUrl: API_ROUTES.payments.byId(payment.id),
      expiresAt: payment.expiresAt ? payment.expiresAt.toISOString() : null,
    },
  };

  reply.header(
    CODI402_HEADERS.wwwAuthenticate,
    `CoDi402 realm="${resource.slug}", amount="${resource.priceCents}", currency="MXN"`,
  );
  reply.header(CODI402_HEADERS.challengeId, payment.id);
  return reply.code(402).send(body);
}

export async function gateRoutes(app: FastifyInstance) {
  const handleGateAccess = async (
    request: FastifyRequest<{
      Params: { slug: string };
      Querystring: { payerPhone?: string };
      Body?: { text?: string; payerPhone?: string };
    }>,
    reply: FastifyReply,
  ) => {
    const resource = await prisma.resource.findUnique({
      where: { slug: request.params.slug },
    });

    if (!resource || !resource.active) {
      return sendError(reply, 404, "NOT_FOUND", "Recurso no encontrado");
    }

    const proofToken = readHeader(request, CODI402_HEADERS.paymentProof);

    // 1. Validar comprobante directo X-Payment-Proof (JWT firmado emitido tras pago CoDi)
    if (proofToken) {
      const decoded = verifyPaymentProof(proofToken, env.PROOF_SIGNING_SECRET);
      if (!decoded || decoded.resourceId !== resource.id) {
        return sendError(
          reply,
          401,
          "PROOF_INVALID",
          "Comprobante X-Payment-Proof invalido para este recurso",
        );
      }

      const payment = await prisma.codiPayment.findUnique({
        where: { id: decoded.paymentId },
      });

      if (
        !payment ||
        payment.status !== "PAID" ||
        payment.proofNonce !== decoded.nonce
      ) {
        return sendError(
          reply,
          401,
          "PROOF_INVALID",
          "El pago asociado no es valido",
        );
      }

      if (payment.proofExpiresAt && payment.proofExpiresAt < new Date()) {
        return sendError(
          reply,
          402,
          "PAYMENT_EXPIRED",
          "Tu pase temporal expiro; genera un nuevo cobro CoDi",
        );
      }

      if (resource.accessMode === "ONE_TIME") {
        // Consumo atomico anti-reuso / anti-compartir
        const updated = await prisma.codiPayment.updateMany({
          where: { id: payment.id, proofUsedAt: null },
          data: { proofUsedAt: new Date() },
        });
        if (updated.count === 0) {
          return sendError(
            reply,
            403,
            "PROOF_ALREADY_USED",
            "Este comprobante de un solo uso ya fue utilizado",
          );
        }
      }

      const payload: UnlockedResourcePayload = {
        resourceId: resource.id,
        slug: resource.slug,
        title: resource.title,
        type: resource.type,
        accessMode: resource.accessMode,
        unlockedAt: new Date().toISOString(),
        expiresAt: payment.proofExpiresAt
          ? payment.proofExpiresAt.toISOString()
          : null,
        claveRastreo: payment.claveRastreo,
        contentMarkdown: resource.contentMarkdown,
        targetUrl: resource.targetUrl,
        fileName: resource.fileName,
        fileMimeType: resource.fileMimeType,
        fileDownloadBase64: resource.fileBytes
          ? Buffer.from(resource.fileBytes).toString("base64")
          : null,
        apiResult:
          resource.type === "API_ENDPOINT"
            ? buildDemoApiResult(request.body?.text)
            : undefined,
      };

      return sendOk(reply, payload);
    }

    // 2. Si el recurso tiene cupo limitado, contar pagados + cobros PENDING vigentes
    // para evitar sobreventa en los ultimos lugares antes de emitir QR CoDi
    if (resource.maxUnlocks !== null) {
      const now = new Date();
      const activePending = await prisma.codiPayment.count({
        where: {
          resourceId: resource.id,
          status: "PENDING",
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
      });
      if (resource.unlockCount + activePending >= resource.maxUnlocks) {
        return sendError(
          reply,
          410,
          "SOLD_OUT",
          "Cupo agotado o reservado para este acceso anticipado; no se generaron cargos",
        );
      }
    }

    // 3. Sin pago valido -> responder HTTP 402 Payment Required con QR CoDi dinamico
    const payerPhone = request.body?.payerPhone ?? request.query?.payerPhone;
    return sendHttp402Challenge(reply, resource, payerPhone);
  };

  app.get("/api/v1/gate/:slug", handleGateAccess);
  app.post("/api/v1/gate/:slug", handleGateAccess);
}

function buildDemoApiResult(inputText?: string) {
  const text = (inputText ?? "Texto de prueba para el endpoint HTTP 402 de Codi402.").trim();
  const words = text.split(/\s+/).filter(Boolean);
  return {
    wordCount: words.length,
    charCount: text.length,
    estimatedReadingSeconds: Math.max(1, Math.ceil(words.length / 3)),
    summary:
      text.length > 140 ? `${text.slice(0, 140)}...` : text,
    processedAt: new Date().toISOString(),
  };
}
