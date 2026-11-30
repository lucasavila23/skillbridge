import { test } from "node:test";
import assert from "node:assert/strict";
import { validateId } from "./nif.js";

test("valid DNI and NIE", () => {
  assert.deepEqual(validateId("12345678Z"), { valid: true, type: "DNI", normalized: "12345678Z" });
  assert.deepEqual(validateId("X1234567L"), { valid: true, type: "NIE", normalized: "X1234567L" });
  assert.equal(validateId("Y1234567X").valid, true);
  assert.equal(validateId("Z1234567R").valid, true);
  assert.equal(validateId("00000000T").valid, true); // remainder 0 -> first letter
});

test("messy but valid input is normalised", () => {
  for (const raw of ["12.345.678-z", "  12345678z ", "12 345 678 Z", "x-1234567-l"]) {
    assert.equal(validateId(raw).valid, true, raw);
  }
  assert.equal(validateId("12.345.678-z").normalized, "12345678Z");
});

test("each kind of mistake has its own reason", () => {
  assert.equal(validateId("12345678A").reason, "wrong-letter");
  assert.equal(validateId("X1234567A").reason, "wrong-letter");
  assert.equal(validateId("1234567Z").reason, "wrong-length");
  assert.equal(validateId("").reason, "wrong-length");
  assert.equal(validateId("A1234567Z").reason, "bad-format");
  assert.equal(validateId("123456789").reason, "bad-format");
  assert.equal(validateId(null).reason, "wrong-length");
});
