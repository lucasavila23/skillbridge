from order_calculator import OrderCalculator


def test_calculator_exists():
    calc = OrderCalculator({"items": []})
    assert calc is not None
