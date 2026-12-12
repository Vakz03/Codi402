import test from "node:test";
import assert from "node:assert/strict";
import { computeRemainingUnlocks } from "./capacity.js";

test("computeRemainingUnlocks devuelve null cuando el recurso no tiene limite de cupo", () => {
  assert.equal(computeRemainingUnlocks(null, 120, 5), null);
});

test("computeRemainingUnlocks descuenta pagados y cobros PENDING vigentes", () => {
  assert.equal(computeRemainingUnlocks(80, 30, 5), 45);
  assert.equal(computeRemainingUnlocks(80, 78, 2), 0);
});

test("computeRemainingUnlocks nunca devuelve valores negativos si se excede el tope", () => {
  assert.equal(computeRemainingUnlocks(50, 50, 3), 0);
  assert.equal(computeRemainingUnlocks(50, 55, 0), 0);
});
