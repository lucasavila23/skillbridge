import unittest
from checkout import order_totals


def item(price, quantity=1):
    return {"sku": "EXAMPLE", "unitPriceCents": price, "quantity": quantity}


class CheckoutTest(unittest.TestCase):
    def test_multiple_items_and_half_cent_vat(self):
        self.assertEqual(order_totals({"items": [item(100, 2), item(50)]}),
                         {"subtotal": 250, "discount": 0, "vat": 53, "total": 303})

    def test_percentage_discount_before_vat(self):
        self.assertEqual(order_totals({"items": [item(1005)], "discountCode": "SAVE10"}),
                         {"subtotal": 1005, "discount": 101, "vat": 190, "total": 1094})

    def test_flat_discount_and_floor(self):
        for price, discount, vat, total in [(700, 500, 42, 242), (300, 300, 0, 0)]:
            with self.subTest(price=price):
                self.assertEqual(order_totals({"items": [item(price)], "discountCode": "FLAT5"}),
                                 {"subtotal": price, "discount": discount, "vat": vat, "total": total})

    def test_invalid_orders(self):
        for order in [{"items": []}, {"items": [item(5, 0)]}, {"items": [item(5, -1)]},
                      {"items": [item(-1)]}, {"items": [item(5)], "discountCode": "XYZ"}]:
            with self.subTest(order=order), self.assertRaises(ValueError):
                order_totals(order)
