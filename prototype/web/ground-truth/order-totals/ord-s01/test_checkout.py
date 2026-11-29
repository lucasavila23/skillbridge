import pytest
from checkout import calculate


def test_plain():
    assert calculate({"items": [{"sku": "a", "unitPriceCents": 1000, "quantity": 2}]})["total"] == 2420


def test_save10():
    r = calculate({"items": [{"sku": "a", "unitPriceCents": 1000, "quantity": 1}], "discountCode": "SAVE10"})
    assert r["discount"] == 100


def test_empty():
    with pytest.raises(ValueError):
        calculate({"items": []})


def test_unknown_code():
    with pytest.raises(ValueError):
        calculate({"items": [{"sku": "a", "unitPriceCents": 100, "quantity": 1}], "discountCode": "X"})
