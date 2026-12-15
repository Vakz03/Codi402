import test, { describe, afterEach } from "node:test";
import assert from "node:assert/strict";
import Fastify from "fastify";
import { PeyProviderError } from "../../lib/errors.js";
import { registerErrorHandlers } from "../../plugins/error-handler.js";

process.env.DATABASE_URL ??= "postgresql://codi402:test@localhost:5432/codi402_test";
process.env.PEY_API_KEY = "test_pey_key";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("PeyLiveAdapter + PeyProviderError", () => {
  test("envia POST /codi/qr con Bearer auth y mapea id + qrString de docs.pey.mx", async () => {
    const { PeyLiveAdapter, toPeyNumRef } = await import("./pey.live.adapter.js");
    const adapter = new PeyLiveAdapter();

    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;
    globalThis.fetch = async (url, init) => {
      capturedUrl = String(url);
      capturedInit = init;
      return new Response(
        JSON.stringify({
          id: "01HXYZQR1234567890ABCDEFGH",
          qrString: '{"TYP":20,"v":{"DEV":"01HXYZQR"}}',
        }),
        { status: 201, headers: { "content-type": "application/json" } },
      );
    };

    const result = await adapter.createCodiCharge({
      amountCents: 15050,
      concept: "Desbloqueo de guia Codi402 con nombre muy largo que excede cuarenta caracteres",
      reference: "ref_test_1",
    });

    assert.equal(capturedUrl, "https://api.pey.mx/codi/qr");
    assert.equal(capturedInit?.method, "POST");
    const headers = capturedInit?.headers as Record<string, string>;
    assert.equal(headers.authorization, "Bearer test_pey_key");

    const sentBody = JSON.parse(String(capturedInit?.body)) as Record<string, unknown>;
    assert.equal(sentBody.amount, 150.5);
    assert.equal(String(sentBody.concept).length, 40);
    assert.equal(sentBody.expiration, 900);
    assert.match(String(sentBody.numRef), /^[0-9]{1,7}$/);
    assert.equal(sentBody.numRef, toPeyNumRef("ref_test_1"));
    assert.equal(toPeyNumRef("12345"), "12345");

    assert.equal(result.provider, "pey_live");
    assert.equal(result.peyTransactionId, "01HXYZQR1234567890ABCDEFGH");
    assert.equal(result.qrPayload, '{"TYP":20,"v":{"DEV":"01HXYZQR"}}');
    assert.equal(result.paymentLinkUrl, null);
    assert.ok(result.expiresAt instanceof Date);
    assert.ok(result.expiresAt.getTime() > Date.now());
  });

  test("envuelve errores HTTP 503, JSON invalido y fallos de red en PeyProviderError (502 sin filtrar upstreamBody)", async () => {
    const { PeyLiveAdapter } = await import("./pey.live.adapter.js");
    const adapter = new PeyLiveAdapter();
    const sample = {
      amountCents: 500,
      concept: "Test Codi402",
      reference: "ref_test_1",
    };

    // 1. Upstream 503 -> PeyProviderError con upstreamBody solo interno
    globalThis.fetch = async () =>
      new Response("secret-upstream-stack-trace", { status: 503 });
    await assert.rejects(
      () => adapter.createCodiCharge(sample),
      (err: unknown) => {
        assert.ok(err instanceof PeyProviderError);
        assert.equal(err.statusCode, 502);
        assert.equal(err.upstreamStatus, 503);
        assert.equal(err.upstreamBody, "secret-upstream-stack-trace");
        return true;
      },
    );

    // 2. HTTP 200 con HTML/JSON invalido -> PeyProviderError
    globalThis.fetch = async () =>
      new Response("<html>maintenance</html>", { status: 200 });
    await assert.rejects(
      () => adapter.createCodiCharge(sample),
      (err: unknown) => err instanceof PeyProviderError && err.statusCode === 502,
    );

    // 3. Error de red -> PeyProviderError
    globalThis.fetch = async () => {
      throw new TypeError("fetch failed");
    };
    await assert.rejects(
      () => adapter.createCodiCharge(sample),
      (err: unknown) => err instanceof PeyProviderError && err.statusCode === 502,
    );

    // 4. Error handler global devuelve 502 PEY_PROVIDER_ERROR sin filtrar upstreamBody
    const app = Fastify({ logger: false });
    registerErrorHandlers(app);
    app.get("/test-pey", async () => {
      throw new PeyProviderError("Fallo pey", {
        upstreamStatus: 503,
        upstreamBody: "secret-upstream-stack-trace",
      });
    });

    try {
      const res = await app.inject({ method: "GET", url: "/test-pey" });
      assert.equal(res.statusCode, 502);
      const body = res.json();
      assert.equal(body.ok, false);
      assert.equal(body.error.code, "PEY_PROVIDER_ERROR");
      assert.ok(!JSON.stringify(body).includes("secret-upstream-stack-trace"));
    } finally {
      await app.close();
    }
  });
});
