# CSV validator

How to run: `python validator.py customers.csv`

It uses the csv module to read rows, then checks required fields, the email (regex), the date format with strptime and duplicate ids with a set. Each invalid row is printed with its row number and reasons, and at the end there's a summary of how many rows were checked, valid and invalid.

I decided to use a set for the ids because looking up in a set is fast even for big exports.
