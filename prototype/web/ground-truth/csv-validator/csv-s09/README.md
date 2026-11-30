# validate-customers (TypeScript)

```
npm install
npx tsx validate.ts customers.csv
```

## How it works
`csv-parse` parses the file (with `trim: true` and `skip_empty_lines: true`), so quoted commas, padding spaces and the trailing newline don't need special code. Each record is checked by `checkRow`, which returns a list of reasons; the main loop prints them with the line number that `csv-parse` gives in `info.lines`.

Dates are checked by parsing `YYYY-MM-DD` with a regex and then building a UTC date and comparing the parts back. `new Date("2024-02-30")` silently rolls over to March 1st, which is exactly the kind of bad date we want to catch.

## Decision
An empty file prints `rows checked: 0, valid: 0, invalid: 0` and exits with code 0 rather than an error. An empty export is suspicious, but the brief says it can happen and I didn't want the nightly job to crash on it. Rows with errors make the script exit with code 1 so a cron job can alert on it.
