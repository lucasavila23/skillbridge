class OrderError(ValueError):
    pass


DISCOUNTS = {"SAVE10", "FLAT5"}
VAT_PERCENT = 21


def round_half_up_percent(amount_cents, percent):
    """amount * percent / 100, rounded half up, in integer maths (no floats)."""
    return (amount_cents * percent + 50) // 100


def discount_for(code, subtotal):
    if code is None:
        return 0
    if code == "SAVE10":
        return round_half_up_percent(subtotal, 10)
    if code == "FLAT5":
        return min(500, subtotal)
    raise OrderError(f"unknown discount code: {code}")


def order_totals(order):
    items = order.get("items") or []
    if not items:
        raise OrderError("order has no items")
    for item in items:
        if item["quantity"] <= 0:
            raise OrderError(f"{item['sku']}: quantity must be at least 1")
        if item["unitPriceCents"] < 0:
            raise OrderError(f"{item['sku']}: price cannot be negative")
    subtotal = sum(i["unitPriceCents"] * i["quantity"] for i in items)
    discount = discount_for(order.get("discountCode"), subtotal)
    taxable = subtotal - discount
    vat = round_half_up_percent(taxable, VAT_PERCENT)
    return {"subtotal": subtotal, "discount": discount, "vat": vat, "total": taxable + vat}
