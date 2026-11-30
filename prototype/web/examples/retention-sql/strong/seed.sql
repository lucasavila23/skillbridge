-- Small test set covering the awkward cases from the brief.
CREATE TABLE users (user_id INTEGER PRIMARY KEY, signup_date TEXT NOT NULL);
CREATE TABLE events (user_id INTEGER NOT NULL, event_date TEXT NOT NULL, event_type TEXT NOT NULL);

-- Cohort week of Mon 2026-03-02
INSERT INTO users VALUES (1, '2026-03-02'), (2, '2026-03-04'), (3, '2026-03-08'), (4, '2026-03-05');
-- Cohort week of Mon 2026-03-09: nobody comes back
INSERT INTO users VALUES (5, '2026-03-09'), (6, '2026-03-12');

INSERT INTO events VALUES
  (1, '2026-03-09', 'open'), (1, '2026-03-09', 'purchase'), (1, '2026-03-10', 'open'), -- retained, 3 events
  (2, '2026-03-17', 'open'),                                                          -- day 13: retained
  (3, '2026-03-14', 'open'),                                                          -- day 6: too early
  (3, '2026-03-01', 'open'),                                                          -- before signup: ignored
  (5, '2026-03-10', 'open'),                                                          -- day 1 only
  (6, '2026-03-26', 'open');                                                          -- day 14: too late
-- user 4 has no events at all
