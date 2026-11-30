# Order totals sample

This is a synthetic submission for testing the local SkillBridge grader.
Run the tests from this folder with `python3 -m unittest -v`.

The checkout function totals quantity times unit price, applies the discount,
and calculates 21% VAT on the discounted amount. I used integer cents so that
a half-cent is always rounded up, including when the percentage discount falls
between cents. For example, 250 cents with no discount yields 53 cents VAT
and a final total of 303 cents.
