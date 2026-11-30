# Checkout total

Tests: `node --test`

My function `checkoutTotal` adds up the items, applies the discount code and adds 21% VAT rounded half up. I kept everything in cents. For rounding I used `Math.round`, which rounds .5 up for positive numbers, so that works for VAT.

I throw an error for an empty order, a zero quantity and an unknown code. I decided to throw errors instead of returning an error object because the caller can catch them in one place.
