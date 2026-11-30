# Customer CSV validator

Run: `python validate.py customers.csv` (Python 3.9+, no extra packages).

## Approach
I read the file with `csv.DictReader` so quoted fields with commas are handled by the standard library instead of by me. Every value is stripped before checking. For each row I collect all of its problems, not just the first one, because whoever fixes the export will want to fix a row in one go. The output is one line per invalid row with the line number from `reader.line_num`, then the summary.

## One decision
For duplicates I report the **second** and later rows, and say on which line the ID first appeared. I thought about flagging both rows, but the first one is usually the real customer, and flagging it would make the invalid count look worse than it is. If the team prefers both, it's a one-line change in `row_errors`.

I kept the email check simple (something@something.tld). A full RFC email regex rejects some real addresses and accepts nonsense anyway; the warehouse import only needs a plausible address.
