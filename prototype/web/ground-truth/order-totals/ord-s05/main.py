def total(order):
    t = 0
    for i in order["items"]:
        t = t + i["unitPriceCents"] * i["quantity"]
    if order.get("discountCode") == "SAVE10":
        t = t * 0.9
    t = t * 1.21
    return t

print(total({"items": [{"sku": "a", "unitPriceCents": 1000, "quantity": 2}]}))
