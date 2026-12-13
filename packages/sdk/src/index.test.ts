import test from "node:test";
import assert from "node:assert/strict";
import { CODI402_HEADERS } from "@codi402/shared";
import {
  buildEmbedSnippet,
  createCodi402Middleware,
  type MinimalRequest,
  type MinimalResponse,
} from "./index.js";

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown = null;

  const res: MinimalResponse = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
    json(payload: unknown) {
      body = payload;
    },
  };

  return {
    res,
    getStatus: () => statusCode,
    getHeaders: () => headers,
    getBody: () => body as Record<string, unknown>,
  };
}

const SECRET = "sdk-test-proof-secret-minimum-32-chars";

test("protect() devuelve 402 Payment Required con headers CoDi402 cuando no hay comprobante", async () => {
  const codi = createCodi402Middleware({
    peyApiKey: "pey_test_byok",
    proofSecret: SECRET,
    mockMode: true,
  });

  const guard = codi.protect({
    resourceKey: "api-resumen",
    title: "Resumen IA $2 MXN",
    priceCents: 200,
    accessMode: "ONE_TIME",
  });

  const mock = createMockRes();
  let nextCalled = false;
  const allowed = await guard({ headers: {} }, mock.res, () => {
    nextCalled = true;
  });

  assert.equal(allowed, false);
  assert.equal(nextCalled, false);
  assert.equal(mock.getStatus(), 402);
  assert.match(
    mock.getHeaders()[CODI402_HEADERS.wwwAuthenticate] ?? "",
    /^CoDi402 realm="api-resumen", amount="200", currency="MXN"$/,
  );
  assert.ok(mock.getHeaders()[CODI402_HEADERS.challengeId]);

  const json = mock.getBody();
  assert.equal(json.protocol, "codi402/v1");
});

test("issueProof() + protect() desbloquea ONE_TIME una vez y bloquea reuso con 403", async () => {
  const codi = createCodi402Middleware({
    peyApiKey: "pey_test_byok",
    proofSecret: SECRET,
    mockMode: true,
  });

  const guard = codi.protect({
    resourceKey: "api-resumen",
    title: "Resumen IA $2 MXN",
    priceCents: 200,
    accessMode: "ONE_TIME",
  });

  const proof = codi.issueProof({
    paymentId: "pay_once_1",
    resourceKey: "api-resumen",
    amountCents: 200,
    accessMode: "ONE_TIME",
  });

  const req: MinimalRequest = {
    headers: { [CODI402_HEADERS.paymentProof]: proof },
  };

  const firstRes = createMockRes();
  let nextCalls = 0;
  const firstAllowed = await guard(req, firstRes.res, () => {
    nextCalls += 1;
  });
  assert.equal(firstAllowed, true);
  assert.equal(nextCalls, 1);

  const secondRes = createMockRes();
  const secondAllowed = await guard(req, secondRes.res, () => {
    nextCalls += 1;
  });
  assert.equal(secondAllowed, false);
  assert.equal(nextCalls, 1);
  assert.equal(secondRes.getStatus(), 403);
  assert.equal(
    (secondRes.getBody().error as { code: string }).code,
    "PROOF_ALREADY_USED",
  );
});

test("TIME_PASS permite multiples accesos y rechaza tokens de otro recurso o monto menor", async () => {
  const codi = createCodi402Middleware({
    peyApiKey: "pey_test_byok",
    proofSecret: SECRET,
    mockMode: true,
  });

  const guard = codi.protect({
    resourceKey: "guia-sat",
    title: "Guia SAT $5 MXN",
    priceCents: 500,
    accessMode: "TIME_PASS",
  });

  const validPass = codi.issueProof({
    paymentId: "pay_pass_1",
    resourceKey: "guia-sat",
    amountCents: 500,
    accessMode: "TIME_PASS",
  });

  const reqValid: MinimalRequest = {
    headers: { [CODI402_HEADERS.paymentProof]: validPass },
  };

  assert.equal(await guard(reqValid, createMockRes().res), true);
  assert.equal(await guard(reqValid, createMockRes().res), true);

  const wrongResourceProof = codi.issueProof({
    paymentId: "pay_other_1",
    resourceKey: "otro-recurso",
    amountCents: 500,
    accessMode: "TIME_PASS",
  });
  const wrongRes = createMockRes();
  assert.equal(
    await guard(
      { headers: { [CODI402_HEADERS.paymentProof]: wrongResourceProof } },
      wrongRes.res,
    ),
    false,
  );
  assert.equal(wrongRes.getStatus(), 402);

  const underpaidProof = codi.issueProof({
    paymentId: "pay_low_1",
    resourceKey: "guia-sat",
    amountCents: 100,
    accessMode: "TIME_PASS",
  });
  const lowRes = createMockRes();
  assert.equal(
    await guard(
      { headers: { [CODI402_HEADERS.paymentProof]: underpaidProof } },
      lowRes.res,
    ),
    false,
  );
  assert.equal(lowRes.getStatus(), 402);
});

test("buildEmbedSnippet genera enlace limpio sin doble diagonal", () => {
  const snippet = buildEmbedSnippet("https://codi402.anyvent.mx/", "guia-sat");
  assert.match(snippet, /href="https:\/\/codi402\.anyvent\.mx\/p\/guia-sat"/);
  assert.match(snippet, /data-codi402-slug="guia-sat"/);
});
