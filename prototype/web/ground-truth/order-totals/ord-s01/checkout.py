VAT = 0.21


def calculate(order):
    items = order.get("items", [])
    if not items:
        raise ValueError("order is empty")
    for item in items:
        if item["quantity"] <= 0:
            raise ValueError("quantity must be positive")
        if item["unitPriceCents"] < 0:
            raise ValueError("price cannot be negative")
    code = order.get("discountCode")
    if code not in (None, "SAVE10", "FLAT5"):
        raise ValueError("unknown discount code")

    subtotal = sum(i["unitPriceCents"] * i["quantity"] for i in items)
    euros = subtotal / 100
    if code == "SAVE10":
        discount = round(euros * 0.10 * 100)
    elif code == "FLAT5":
        discount = 500
    else:
        discount = 0
    taxable = subtotal - discount
    vat = round(taxable / 100 * VAT * 100)
    return {"subtotal": subtotal, "discount": discount, "vat": vat, "total": taxable + vat}
