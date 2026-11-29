# Checkout totals

Run the tests with `python -m pytest`.

## Approach
`calculate(order)` validates the order (items present, quantity > 0, price >= 0, known code) and then computes the subtotal, the discount, VAT at 21% and the total. I convert to euros for the percentage maths because it's easier to read, and convert back to cents with `round()` at the end of each step.

## Decision
I raise a `ValueError` with a message for every invalid case instead of returning `None`, because a checkout that silently gets `None` would be much harder to debug than one that gets an explicit error.
