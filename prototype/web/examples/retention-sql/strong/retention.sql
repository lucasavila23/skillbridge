-- Week-1 retention by Monday-based signup cohort (SQLite).
WITH cohorts AS (
  SELECT
    user_id,
    date(signup_date) AS signup_date,
    -- 'weekday 0' moves to the coming Sunday (or stays on it); 6 days back is that week's Monday.
    date(signup_date, 'weekday 0', '-6 days') AS cohort_week
  FROM users
),
retained AS (
  -- DISTINCT: several events in the window still count the user once.
  SELECT DISTINCT c.user_id
  FROM cohorts AS c
  JOIN events AS e ON e.user_id = c.user_id
  WHERE date(e.event_date) BETWEEN date(c.signup_date, '+7 days') AND date(c.signup_date, '+13 days')
)
SELECT
  c.cohort_week,
  COUNT(*)                                          AS cohort_size,
  COUNT(r.user_id)                                  AS retained_week1,
  ROUND(100.0 * COUNT(r.user_id) / COUNT(*), 1)     AS retention_pct
FROM cohorts AS c
LEFT JOIN retained AS r ON r.user_id = c.user_id   -- LEFT JOIN keeps users (and cohorts) with nobody retained
GROUP BY c.cohort_week
ORDER BY c.cohort_week;
