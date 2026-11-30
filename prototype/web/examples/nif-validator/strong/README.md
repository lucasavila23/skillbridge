# DNI / NIE validator

## How to run

Node.js 18 or newer, no dependencies:

```bash
node --test
```

Use it with `import { validateId } from "./nif.js"`. It returns `{ valid, type, normalized, reason }`, where `reason` is `wrong-length`, `bad-format` or `wrong-letter`.

## Approach

First I normalise: upper-case, then remove spaces, dots and hyphens, so `12.345.678-z` becomes `12345678Z`. Then I check the length, then the shape with two regular expressions (8 digits and a letter for DNI; X/Y/Z, 7 digits and a letter for NIE). For a NIE I swap the first letter for 0, 1 or 2. Finally the number modulo 23 picks the expected control letter from the table.

## One decision

I check the length before the format and return a separate reason for each. In the app, "you typed 8 characters" and "the last letter doesn't match" need different messages: the first is usually a missing digit, the second usually a typo in one digit. A single "invalid" would leave the customer guessing, and that guessing is exactly what sends applications to manual review.
