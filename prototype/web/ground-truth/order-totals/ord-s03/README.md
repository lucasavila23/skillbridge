# Checkout totals

```
pip install pytest
pytest
```

## Approach
`order_totals` validates the order first, then computes subtotal → discount → VAT on the discounted amount → total. Everything stays in integer cents. Both percentages (the 10% discount and the 21% VAT) go through one helper, `round_half_up_percent`, which does `(amount * percent + 50) // 100`, so there are no floats anywhere.

## One decision
The brief says VAT rounds half up but doesn't say how to round the SAVE10 discount (10% of 5997 is 599.7). I round it half up too, for the same reason: it's one rule for the customer to understand and one helper in the code. I wrote a test for that exact case so the decision is visible and easy to change if finance disagrees.

I avoided Python's `round()` because it uses banker's rounding (`round(10.5) == 10`), which would break the "half up" rule on exact halves; there's a test for 21% of 50 = 10.5 → 11.
