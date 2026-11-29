# order-totals (TypeScript)

`npm install` then `npm test` (Vitest).

## Approach
`orderTotals()` in `totals.ts` first throws a `OrderError` for anything invalid (empty items, quantity < 1, negative price, unknown code), then works out subtotal, discount, VAT and total. All amounts are integers in cents. Percentages are done with integer maths: `Math.floor((amount * pct + 50) / 100)`, which is half-up for non-negative amounts — and amounts can't be negative after validation.

## Decision
I validate *every* item before calculating anything and throw on the first bad one, instead of collecting all errors. Checkout shows one message at a time anyway, and failing fast means a half-calculated total can never leak out. FLAT5 is `Math.min(500, subtotal)` so a 3 € order becomes 0, not negative.
