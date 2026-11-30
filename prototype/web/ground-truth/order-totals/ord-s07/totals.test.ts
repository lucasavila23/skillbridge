import { describe, expect, it } from "vitest";
import { OrderError, orderTotals } from "./totals";

const item = (unitPriceCents: number, quantity = 1) => ({ sku: "X", unitPriceCents, quantity });

describe("orderTotals", () => {
  it("adds VAT to a plain order", () => {
    expect(orderTotals({ items: [item(1000, 2)] })).toEqual({ subtotal: 2000, discount: 0, vat: 420, total: 2420 });
  });
  it("SAVE10 takes 10% off, rounded half up", () => {
    expect(orderTotals({ items: [item(1999, 3)], discountCode: "SAVE10" })).toEqual({ subtotal: 5997, discount: 600, vat: 1133, total: 6530 });
  });
  it("FLAT5 never goes below zero", () => {
    expect(orderTotals({ items: [item(300)], discountCode: "FLAT5" }).total).toBe(0);
  });
  it("VAT rounds half up on an exact half", () => {
    expect(orderTotals({ items: [item(50)] }).vat).toBe(11);
  });
  it.each([
    [{ items: [] }],
    [{ items: [item(100, 0)] }],
    [{ items: [item(-5)] }],
    [{ items: [item(100)], discountCode: "BOGUS" }],
  ])("rejects %j", (o) => {
    expect(() => orderTotals(o)).toThrow(OrderError);
  });
});
