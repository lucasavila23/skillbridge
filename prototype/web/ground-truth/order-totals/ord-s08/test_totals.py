import pytest

from totals import OrderError, order_totals


def order(*items, code=None):
    o = {"items": [{"sku": s, "unitPriceCents": p, "quantity": q} for s, p, q in items]}
    if code:
        o["discountCode"] = code
    return o


def test_no_discount():
    assert order_totals(order(("A", 1000, 2))) == {"subtotal": 2000, "discount": 0, "vat": 420, "total": 2420}


def test_save10_rounds_discount_half_up():
    # 10% of 5997 = 599.7 -> 600
    r = order_totals(order(("A", 1999, 3), code="SAVE10"))
    assert r["discount"] == 600
    assert r["vat"] == 1133  # 21% of 5397 = 1133.37
    assert r["total"] == 6530


def test_flat5_never_below_zero():
    r = order_totals(order(("A", 300, 1), code="FLAT5"))
    assert r == {"subtotal": 300, "discount": 300, "vat": 0, "total": 0}


def test_vat_rounds_half_up_exactly_at_half():
    # 21% of 50 = 10.5 -> 11
    assert order_totals(order(("A", 50, 1)))["vat"] == 11


@pytest.mark.parametrize("bad", [
    {"items": []},
    order(("A", 100, 0)),
    order(("A", -1, 1)),
    order(("A", 100, 1), code="FREE"),
])
def test_rejects_invalid_orders(bad):
    with pytest.raises(OrderError):
        order_totals(bad)
