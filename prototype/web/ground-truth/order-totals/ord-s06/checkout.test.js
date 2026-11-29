const test = require("node:test");
const assert = require("node:assert");
const { checkoutTotal } = require("./checkout");

test("SAVE10", () => {
  const r = checkoutTotal({ items: [{ sku: "a", unitPriceCents: 1999, quantity: 3 }], discountCode: "SAVE10" });
  assert.strictEqual(r.total, 6530);
});

test("empty order throws", () => {
  assert.throws(() => checkoutTotal({ items: [] }));
});
