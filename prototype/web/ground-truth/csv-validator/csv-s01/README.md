# Customer export checker

`python3 checker.py path/to/customers.csv`

## Approach
I use Python's `csv` module so quoted names like "Pérez, Ana" stay in one field. Each row is stripped and checked for missing required fields and a valid-looking email; bad rows are printed with their line number and the reason, and a summary line comes at the end. Blank lines are skipped and an empty file just prints a zero summary.

## Decision
I print every reason for a row on one line instead of one line per reason, so the output has exactly one line per bad row and is easy to count with `wc -l`.
