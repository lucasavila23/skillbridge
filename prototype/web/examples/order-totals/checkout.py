def order_totals(order):
    items = order["items"]
    if not items:
        raise ValueError("Include at least one item.")
    subtotal = 0
    for item in items:
        price, quantity = item["unitPriceCents"], item["quantity"]
        if type(price) is not int or price < 0:
            raise ValueError("Price must be a nonnegative whole number of cents.")
        if type(quantity) is not int or quantity <= 0:
            raise ValueError("Quantity must be a positive whole number.")
        subtotal += price * quantity

    code = order.get("discountCode")
    if code is None:
        discount = 0
    elif code == "SAVE10":
        discount = (subtotal + 5) // 10
    elif code == "FLAT5":
        discount = min(500, subtotal)
    else:
        raise ValueError("Unknown discount code.")

    discounted = subtotal - discount
    vat = (discounted * 21 + 50) // 100
    return {"subtotal": subtotal, "discount": discount, "vat": vat, "total": discounted + vat}
