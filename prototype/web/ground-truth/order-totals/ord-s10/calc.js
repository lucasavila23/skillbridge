function subtotal(items) {
  let s = 0;
  for (const i of items) s += i.unitPriceCents * i.quantity;
  return s;
}

module.exports = { subtotal };
