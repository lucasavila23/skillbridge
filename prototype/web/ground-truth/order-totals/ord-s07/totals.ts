export class OrderError extends Error {}

export type Item = { sku: string; unitPriceCents: number; quantity: number };
export type Order = { items: Item[]; discountCode?: string };

const percentHalfUp = (amount: number, pct: number) => Math.floor((amount * pct + 50) / 100);

function discount(code: string | undefined, subtotal: number): number {
  if (code === undefined) return 0;
  if (code === "SAVE10") return percentHalfUp(subtotal, 10);
  if (code === "FLAT5") return Math.min(500, subtotal);
  throw new OrderError(`Unknown discount code: ${code}`);
}

export function orderTotals(order: Order) {
  if (!order.items?.length) throw new OrderError("Order has no items");
  for (const it of order.items) {
    if (!Number.isInteger(it.quantity) || it.quantity <= 0) throw new OrderError(`${it.sku}: quantity must be a positive integer`);
    if (!Number.isInteger(it.unitPriceCents) || it.unitPriceCents < 0) throw new OrderError(`${it.sku}: price must be a non-negative integer`);
  }
  const subtotal = order.items.reduce((s, it) => s + it.unitPriceCents * it.quantity, 0);
  const off = discount(order.discountCode, subtotal);
  const vat = percentHalfUp(subtotal - off, 21);
  return { subtotal, discount: off, vat, total: subtotal - off + vat };
}
