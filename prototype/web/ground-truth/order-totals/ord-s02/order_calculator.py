class OrderCalculator:
    """Calculates order totals following best practices."""

    VAT_RATE = 0.21

    def __init__(self, order):
        self.order = order

    def calculate_subtotal(self):
        """Calculate the subtotal."""
        return sum(item["unitPriceCents"] * item["quantity"] for item in self.order["items"])

    def calculate_discount(self, subtotal):
        """Calculate the discount."""
        code = self.order.get("discountCode")
        if code == "SAVE10":
            return subtotal * 0.1
        if code == "FLAT5":
            return 500
        return 0

    def calculate_total(self):
        """Calculate the total."""
        subtotal = self.calculate_subtotal()
        discount = self.calculate_discount(subtotal)
        vat = (subtotal - discount) * self.VAT_RATE
        return {"subtotal": subtotal, "discount": discount, "vat": vat, "total": subtotal - discount + vat}
