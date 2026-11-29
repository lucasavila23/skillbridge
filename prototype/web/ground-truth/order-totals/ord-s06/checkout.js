function checkoutTotal(order) {
  if (!order.items || order.items.length === 0) throw new Error("empty order");
  let subtotal = 0;
  for (const item of order.items) {
    if (item.quantity <= 0) throw new Error("bad quantity");
    subtotal += item.unitPriceCents * item.quantity;
  }
  let discount = 0;
  if (order.discountCode === "SAVE10") discount = Math.round(subtotal / 10);
  else if (order.discountCode === "FLAT5") discount = Math.min(500, subtotal);
  else if (order.discountCode) throw new Error("unknown code");
  const vat = Math.round(((subtotal - discount) * 21) / 100);
  return { subtotal, discount, vat, total: subtotal - discount + vat };
}

module.exports = { checkoutTotal };
