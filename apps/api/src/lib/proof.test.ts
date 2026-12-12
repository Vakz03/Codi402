import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { signPaymentProof, verifyPaymentProof } from "./proof.js";

const SECRET = "test-proof-secret-codi402-minimum-32-chars";

test("signPaymentProof y verifyPaymentProof validan un comprobante legitimo", () => {
  const token = signPaymentProof(
    {
      paymentId: "pay_123",
      nonce: "nonce_abc",
      resourceId: "res_1",
      accessMode: "ONE_TIME",
      amountCents: 500,
    },
    SECRET,
    3600,
  );

  const decoded = verifyPaymentProof(token, SECRET);
  assert.ok(decoded);
  assert.equal(decoded.paymentId, "pay_123");
  assert.equal(decoded.nonce, "nonce_abc");
  assert.equal(decoded.resourceId, "res_1");
  assert.equal(decoded.accessMode, "ONE_TIME");
  assert.equal(decoded.amountCents, 500);
});

test("verifyPaymentProof rechaza tokens firmados con otro secreto o alterados", () => {
  const token = signPaymentProof(
    {
      paymentId: "pay_999",
      nonce: "nonce_xyz",
      resourceId: "res_2",
      accessMode: "TIME_PASS",
      amountCents: 1000,
    },
    SECRET,
    3600,
  );

  assert.equal(verifyPaymentProof(token, "wrong-secret-0000000000000000"), null);
  assert.equal(verifyPaymentProof(`${token}tampered`, SECRET), null);
});

test("verifyPaymentProof rechaza tokens expirados", () => {
  const expiredToken = signPaymentProof(
    {
      paymentId: "pay_exp",
      nonce: "nonce_exp",
      resourceId: "res_3",
      accessMode: "TIME_PASS",
      amountCents: 500,
    },
    SECRET,
    -10,
  );

  assert.equal(verifyPaymentProof(expiredToken, SECRET), null);
});

test("verifyPaymentProof rechaza tokens con emisor incorrecto o claims incompletos", () => {
  const wrongIssuer = jwt.sign(
    {
      paymentId: "pay_iss",
      nonce: "nonce_iss",
      resourceId: "res_4",
      accessMode: "ONE_TIME",
      amountCents: 500,
    },
    SECRET,
    { algorithm: "HS256", expiresIn: 300, issuer: "other-service" },
  );

  const missingNonce = jwt.sign(
    {
      paymentId: "pay_incomplete",
      resourceId: "res_4",
      accessMode: "ONE_TIME",
      amountCents: 500,
    },
    SECRET,
    { algorithm: "HS256", expiresIn: 300, issuer: "codi402" },
  );

  assert.equal(verifyPaymentProof(wrongIssuer, SECRET), null);
  assert.equal(verifyPaymentProof(missingNonce, SECRET), null);
});
