# Week-1 retention by signup cohort

**Dialect:** SQLite (3.35 or newer).

## How to run

```bash
cat seed.sql retention.sql | sqlite3 -header -column
```

`seed.sql` builds a small test set; against your own data, run only `retention.sql`.

Expected output for the test set:

| cohort_week | cohort_size | retained_week1 | retention_pct |
|---|---|---|---|
| 2026-03-02 | 4 | 2 | 50.0 |
| 2026-03-09 | 2 | 0 | 0.0 |

## Approach

The query works in two named steps. `cohorts` gives every user a signup date and the Monday of their signup week. `retained` lists each user who has at least one event 7 to 13 days after signing up. The final select joins them and counts per cohort.

The test data deliberately includes a user with three events in the window (counted once), an event exactly on day 13 (counted), events on day 6 and day 14 (not counted), an event before signup (ignored), a user with no events, and a whole cohort where nobody returned.

## One decision

I used a `LEFT JOIN` from cohorts to retained users instead of joining users to events directly. Joining events first would drop users with no events, which makes the cohort look smaller and retention look better than it is. Starting from users means the denominator is always the whole cohort, and the week where nobody came back still shows up with 0 instead of disappearing.
