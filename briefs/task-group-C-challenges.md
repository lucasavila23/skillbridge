# Task group C: challenges and rubric

**Goal:** challenges stored as JSON, loaded and validated, each labelled as an example written by the team.

**Files allowed:** `prototype/web/challenges/*.json`, `src/lib/types.ts`, `src/lib/challenges.ts` and its test.

**Limits:** every challenge shows the "example challenge" label. Each has at least one must-pass criterion and a published pass mark.

**Done-check:** the loader test fails on a malformed file. A second teammate finds the rubric unambiguous.

**Delivered:**
- C1–C3: `csv-validator` and `order-totals` in `6fb06fa`, and the loader in `src/lib/challenges.ts`.
- Four more challenges (SQL, frontend, backend, Spanish ID check), each with strong and weak samples: PR #34 (`0f03d64`).
- The teammate rubric review is not recorded in Git.
