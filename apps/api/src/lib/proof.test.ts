import test from "node:test";
import assert from "node:assert/strict";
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
