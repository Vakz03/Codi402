import crypto from "node:crypto";
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import Fastify from "fastify";
import { API_ROUTES } from "@codi402/shared";
import { registerErrorHandlers } from "../../plugins/error-handler.js";

process.env.DATABASE_URL ??= "postgresql://codi402:test@localhost:5432/codi402_test";

const TEST_SECRET_RAW = crypto.randomBytes(24);
const TEST_WEBHOOK_SECRET = `whsec_${TEST_SECRET_RAW.toString("base64")}`;

function signStandardWebhook(
  rawBody: string,
  secret: string,
  webhookId = "msg_test_123",
  webhookTimestamp = String(Math.floor(Date.now() / 1000)),
) {
  const key = secret.startsWith("whsec_")
    ? Buffer.from(secret.slice("whsec_".length), "base64")
    : Buffer.from(secret, "utf8");
  const sig = crypto
    .createHmac("sha256", key)
    .update(`${webhookId}.${webhookTimestamp}.${rawBody}`)
    .digest("base64");
  return {
    "webhook-id": webhookId,
    "webhook-timestamp": webhookTimestamp,
    "webhook-signature": `v1,${sig}`,
  };
}

describe("verifyStandardWebhookSignature", () => {
  test("acepta firma whsec_ valida y multiples firmas separadas por espacio", async () => {
    const { verifyStandardWebhookSignature } = await import("./pey.webhook.js");
    const rawBody = '{"type":"codi.qr.payment_received","codiQrId":"qr_1"}';
    const now = 1_700_000_000;
    const headers = signStandardWebhook(
      rawBody,
      TEST_WEBHOOK_SECRET,
      "msg_1",
      String(now),
    );

    assert.equal(
      verifyStandardWebhookSignature({
        rawBody,
        webhookId: headers["webhook-id"],
        webhookTimestamp: headers["webhook-timestamp"],
        webhookSignature: `v1,invalidbase64== ${headers["webhook-signature"]}`,
        secret: TEST_WEBHOOK_SECRET,
        nowSeconds: now + 30,
      }),
      true,
    );
  });

  test("rechaza firma invalida, cuerpo alterado y versiones distintas a v1", async () => {
    const { verifyStandardWebhookSignature } = await import("./pey.webhook.js");
    const rawBody = '{"type":"codi.qr.payment_received","codiQrId":"qr_1"}';
    const now = 1_700_000_000;
    const headers = signStandardWebhook(
      rawBody,
      TEST_WEBHOOK_SECRET,
      "msg_2",
      String(now),
    );

    // Cuerpo modificado
    assert.equal(
      verifyStandardWebhookSignature({
        rawBody: rawBody + " ",
        webhookId: headers["webhook-id"],
        webhookTimestamp: headers["webhook-timestamp"],
        webhookSignature: headers["webhook-signature"],
        secret: TEST_WEBHOOK_SECRET,
        nowSeconds: now,
      }),
      false,
    );

    // Firma con version v2 en lugar de v1
    assert.equal(
      verifyStandardWebhookSignature({
        rawBody,
        webhookId: headers["webhook-id"],
        webhookTimestamp: headers["webhook-timestamp"],
        webhookSignature: headers["webhook-signature"].replace("v1,", "v2,"),
        secret: TEST_WEBHOOK_SECRET,
        nowSeconds: now,
      }),
      false,
    );
  });

  test("rechaza timestamps expirados, futuros fuera de tolerancia o no numericos", async () => {
    const { verifyStandardWebhookSignature } = await import("./pey.webhook.js");
    const rawBody = '{"type":"codi.qr.payment_received"}';
    const now = 1_700_000_000;

    // 301 segundos en el pasado (> 300s)
    const staleHeaders = signStandardWebhook(
      rawBody,
      TEST_WEBHOOK_SECRET,
      "msg_stale",
      String(now - 301),
    );
    assert.equal(
      verifyStandardWebhookSignature({
        rawBody,
        webhookId: staleHeaders["webhook-id"],
        webhookTimestamp: staleHeaders["webhook-timestamp"],
        webhookSignature: staleHeaders["webhook-signature"],
        secret: TEST_WEBHOOK_SECRET,
        nowSeconds: now,
      }),
      false,
    );

    // 301 segundos en el futuro
    const futureHeaders = signStandardWebhook(
      rawBody,
      TEST_WEBHOOK_SECRET,
      "msg_future",
      String(now + 301),
    );
    assert.equal(
      verifyStandardWebhookSignature({
        rawBody,
        webhookId: futureHeaders["webhook-id"],
        webhookTimestamp: futureHeaders["webhook-timestamp"],
        webhookSignature: futureHeaders["webhook-signature"],
        secret: TEST_WEBHOOK_SECRET,
        nowSeconds: now,
      }),
      false,
    );

    // Timestamp no numerico
    assert.equal(
      verifyStandardWebhookSignature({
        rawBody,
        webhookId: "msg_bad_ts",
        webhookTimestamp: "not-a-timestamp",
        webhookSignature: staleHeaders["webhook-signature"],
        secret: TEST_WEBHOOK_SECRET,
        nowSeconds: now,
      }),
      false,
    );
  });
});

describe("POST /api/v1/webhooks/pey", () => {
  test("valida firma sobre rawBody con formato JSON no canonico y filtra eventos", async () => {
    const { paymentsRoutes } = await import("./payments.routes.js");

    const settledCalls: Array<{ paymentId: string; claveRastreo: string }> = [];
    const statusCalls: Array<{ paymentId: string; status: "EXPIRED" | "FAILED" }> = [];

    const app = Fastify({ logger: false });
    registerErrorHandlers(app);
    await app.register(paymentsRoutes, {
      peyMode: "live",
      webhookSecret: TEST_WEBHOOK_SECRET,
      findPaymentByPeyTransactionId: async (txId: string) => {
        if (txId === "01HXYZQR1234567890ABCDEFGH" || txId === "plink_1") {
          return { id: "pay_1", status: "PENDING" as const };
        }
        return null;
      },
      settlePayment: async (paymentId: string, claveRastreo: string) => {
        settledCalls.push({ paymentId, claveRastreo });
      },
      markPaymentStatus: async (
        paymentId: string,
        status: "EXPIRED" | "FAILED",
      ) => {
        statusCalls.push({ paymentId, status });
      },
    });

    try {
      // 1. JSON con espacios, saltos de linea y orden de llaves no canonico
      const nonCanonicalRawBody = `{\n  "type" :  "codi.qr.payment_received" ,\n  "transactionId": "01HXYZTXN1234567890RSTUVWX",\n  "codiQrId" : "01HXYZQR1234567890ABCDEFGH",\n  "amount": 150\n}`;
      const validHeaders = signStandardWebhook(
        nonCanonicalRawBody,
        TEST_WEBHOOK_SECRET,
      );

      const okRes = await app.inject({
        method: "POST",
        url: API_ROUTES.webhooks.pey,
        headers: {
          "content-type": "application/json",
          ...validHeaders,
        },
        payload: nonCanonicalRawBody,
      });

      assert.equal(okRes.statusCode, 200);
      assert.deepEqual(okRes.json(), {
        ok: true,
        data: { received: true, paymentId: "pay_1" },
      });
      assert.deepEqual(settledCalls, [
        { paymentId: "pay_1", claveRastreo: "01HXYZTXN1234567890RSTUVWX" },
      ]);

      // 2. Firma invalida -> 401 WEBHOOK_INVALID_SIGNATURE
      const badSigRes = await app.inject({
        method: "POST",
        url: API_ROUTES.webhooks.pey,
        headers: {
          "content-type": "application/json",
          ...validHeaders,
          "webhook-signature": "v1,AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
        },
        payload: nonCanonicalRawBody,
      });
      assert.equal(badSigRes.statusCode, 401);
      assert.equal(badSigRes.json().error.code, "WEBHOOK_INVALID_SIGNATURE");

      // 3. Evento payment_link.status_updated con status PROCESSING -> ignorado, no liquida
      const processingRaw = JSON.stringify({
        type: "payment_link.status_updated",
        paymentLinkId: "plink_1",
        status: "PROCESSING",
      });
      const processingRes = await app.inject({
        method: "POST",
        url: API_ROUTES.webhooks.pey,
        headers: {
          "content-type": "application/json",
          ...signStandardWebhook(processingRaw, TEST_WEBHOOK_SECRET),
        },
        payload: processingRaw,
      });
      assert.equal(processingRes.statusCode, 200);
      assert.deepEqual(processingRes.json(), { ok: true, data: { ignored: true } });
      assert.equal(settledCalls.length, 1);

      // 4. Evento expirado -> marca EXPIRED y NO liquida como PAID
      const expiredRaw = JSON.stringify({
        type: "codi.qr.expired",
        codiQrId: "01HXYZQR1234567890ABCDEFGH",
      });
      const expiredRes = await app.inject({
        method: "POST",
        url: API_ROUTES.webhooks.pey,
        headers: {
          "content-type": "application/json",
          ...signStandardWebhook(expiredRaw, TEST_WEBHOOK_SECRET),
        },
        payload: expiredRaw,
      });
      assert.equal(expiredRes.statusCode, 200);
      assert.deepEqual(expiredRes.json(), {
        ok: true,
        data: { received: true, paymentId: "pay_1", status: "EXPIRED" },
      });
      assert.equal(settledCalls.length, 1);
      assert.deepEqual(statusCalls, [{ paymentId: "pay_1", status: "EXPIRED" }]);

      // 5. Evento fallido -> marca FAILED y NO liquida como PAID
      const failedRaw = JSON.stringify({
        type: "payment_link.status_updated",
        paymentLinkId: "plink_1",
        status: "FAILED",
      });
      const failedRes = await app.inject({
        method: "POST",
        url: API_ROUTES.webhooks.pey,
        headers: {
          "content-type": "application/json",
          ...signStandardWebhook(failedRaw, TEST_WEBHOOK_SECRET),
        },
        payload: failedRaw,
      });
      assert.equal(failedRes.statusCode, 200);
      assert.deepEqual(failedRes.json(), {
        ok: true,
        data: { received: true, paymentId: "pay_1", status: "FAILED" },
      });
      assert.equal(settledCalls.length, 1);
      assert.deepEqual(statusCalls, [
        { paymentId: "pay_1", status: "EXPIRED" },
        { paymentId: "pay_1", status: "FAILED" },
      ]);
    } finally {
      await app.close();
    }
  });
});
