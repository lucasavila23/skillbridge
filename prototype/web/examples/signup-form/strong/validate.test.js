import { test } from "node:test";
import assert from "node:assert/strict";
import { validate } from "./validate.js";

const good = { name: "Lucía Pérez", email: "lucia@example.com", password: "secreto12", terms: true };

test("a complete form has no errors", () => {
  assert.deepEqual(validate(good), {});
});

test("each rule reports its own field", () => {
  assert.deepEqual(Object.keys(validate({ ...good, name: "   " })), ["name"]);
  assert.deepEqual(Object.keys(validate({ ...good, email: "lucia@" })), ["email"]);
  assert.deepEqual(Object.keys(validate({ ...good, password: "short1" })), ["password"]);
  assert.deepEqual(Object.keys(validate({ ...good, password: "longenough" })), ["password"]);
  assert.deepEqual(Object.keys(validate({ ...good, terms: false })), ["terms"]);
});

test("an empty form reports every field, in form order", () => {
  assert.deepEqual(Object.keys(validate({})), ["name", "email", "password", "terms"]);
});
