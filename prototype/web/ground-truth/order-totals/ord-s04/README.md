# Order totals

Usage: `from totals import order_totals` and call it with the order dict. There are no automated tests yet; I checked the examples by hand in the Python shell (for example 3 × 19.99 € with SAVE10 gives a total of 65.30 €).

## Approach
Validate first, then subtotal, discount, VAT on the discounted subtotal, total. All in integer cents. Rounding half up is done with integer arithmetic so floats never appear.

## Decision
FLAT5 uses `min(500, subtotal)` so the discount can never be bigger than the order; otherwise a 3 € order would have a negative total and VAT, which doesn't make sense for a payment.
