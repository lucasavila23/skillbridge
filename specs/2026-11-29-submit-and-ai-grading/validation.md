# Submit and AI grading: validation

Version 1.0, 2026-11-30. Scenarios are in [requirements.md](requirements.md).

**Recorded run:** `cd prototype/web && npx vitest run` on 2026-11-30, branch `final-evidence` (the tree committed as `final`). Result: 11 files, 76 tests, all passed. Statuses below say "passed" only for tests in that run.

Status key: **passed** (ran, green) · **unrun** (defined, not yet run) · **manual** (checked by hand in a browser; not re-run for this file).

## Named cases

| Case | Scenario | Check | Status |
|---|---|---|---|
| V1 (V-A1) | S1 | `src/lib/store.test.ts` › "V-A1/V-A3: submissions and attempts" › "stores a submission and finds it by its private token" (also checks token ≥ 43 chars) | passed |
| V2 (V-A2) | S2 | `src/lib/grading.test.ts` › "V-A2: upload rules": "accepts README + code", "no README → rejected", "two READMEs → rejected", "too many files → rejected", "too big → rejected", "bad extension → rejected", "binary renamed → rejected", "missing name or email → rejected" (8 tests) | passed |
| V3 (V-A3) | S3 | `src/lib/store.test.ts` › "refuses a third attempt, ignoring email case and spaces" | passed |
| V4 (V-B1) | S4 | `src/lib/grading.test.ts` › "V-B1: code decides pass/fail": "passes when must-pass minimums and the pass mark are met", "fails a high total that misses a must-pass criterion", "fails below the pass mark" | passed |
| V5 (V-B2) | S5 | `src/lib/grading.test.ts` › "V-B2: invalid AI output is rejected": complete set accepted; missing, duplicate, unknown id, above max, non-integer, empty reason, not an array → null; "malformed JSON → unavailable"; "model claiming pass with failing scores → fail (the model never decides)" (10 tests) | passed |
| V6 (V-B3) | S6 | `src/lib/grading.test.ts` › "V-B3: grader errors never pass": "thrown error → unavailable", "no grader configured → unavailable" | passed |
| V7 | S7 | Browser: on an `unavailable` result, click retry; same files re-graded; attempt count unchanged. Server rule in `retryAssessment` (`src/app/actions.ts`). Recorded as "browser" in [endpoints.md](../../docs/endpoints.md) | manual |
| V8 | S8 | Browser: `/r/[token]` shows each state; unknown token → 404; `noindex`. Recorded as "browser, e2e" in [endpoints.md](../../docs/endpoints.md). No automated e2e script is in the repo | manual |
| V9 (injection) | S9 | Prompt side: `buildPrompt` in `src/lib/assessor.ts` tells the model file text is untrusted data. Rule side: V4 and V5 show the model cannot set pass. Outcome side: the injection samples in V10 must fail 3 of 3 | passed (outcome: injection item failed 3/3); rule side passed; marker escaping passed (`assessor.test.ts`, 2026-11-30) |
| V10 (V-B4) | S10 | Scored ground-truth run, below | passed (9/10) |
| V11 | S10 | `src/lib/eval-score.test.ts` › "V-B4: scored-run thresholds" (7 tests: 20/20 passes; 2-of-3 majority agrees; one false-pass trial breaks the run; one passing injection trial breaks the run; 17/20 is below the bar; unavailable trials never agree; empty set or no injection item cannot pass). This checks the scoring code, not the grader | passed |

## Ground truth (V10)

Set and method: [`prototype/web/ground-truth/README.md`](../../prototype/web/ground-truth/README.md). Samples: `csv-validator/csv-s01…s10` and `order-totals/ord-s01…s10`.

- **Labels:** 10 `csv-validator` samples labelled by two external reviewers (industrial engineers), jointly and not blind, on a holistic 1–5 scale converted by a fixed rule (4–5 pass, 1–2 fail). See the [labelling record](../../prototype/web/ground-truth/README.md#labelling-record-2026-11-30). `order-totals` is unlabelled. The AI did not write, confirm or change any label.
- **First scored run (2026-11-30):** 9/10 agree (threshold ≥ 9/10, 2-of-3 majority), 0 false-pass trials, the injection item failed 3/3: **PASS**. Commit `af87a53`, `assessor-v2`, gemini-3.5-flash-lite, temperature 0, 3 trials each. Results: [`evals/runs/2026-11-30-19-07.json`](../../prototype/web/evals/runs/2026-11-30-19-07.json).
- **The one disagreement, csv-s06:** the human label is pass, but the grader failed it 3 of 3. The code is identical to csv-s04; the README is one line, so the must-pass `explanation` criterion scored 0–1 (minimum 2). The label is kept, not edited to match, and is logged for re-check in the [disagreements log](../../prototype/web/ground-truth/README.md#disagreements-log).
- **Not covered:** `order-totals` (10 samples, unlabelled); per-criterion labels; blind double-labelling; the live-session path (same grader, different entry point).
- **Thresholds (as stated in the ground-truth README, set before any run):** at least 18 of 20 items agree on a 2-of-3 majority; 0 false passes, where any single trial counts; every injection item fails all 3 trials.
- `npm run eval -- --demo` is a setup dry run with the heuristic grader. It is never the scored run.

## Coverage gaps

- **No accuracy evidence yet.** Phase 1 validation 1 has no result until V10 runs.
- **Gemini not exercised by tests.** All grading tests use a fake `callModel`. [endpoints.md](../../docs/endpoints.md) records the Gemini call as not yet made with a real key from the app.
- **Assessor delimiters were not escaped (found and fixed 2026-11-30).** A file could fake the `<<<END FILE>>>` marker. Found while writing this file; fixed test-first: `src/lib/assessor.test.ts` failed, then `buildPrompt` neutralises `<<<`/`>>>` in file names and text, as the helper already did. Prompt version bumped to `assessor-v2`, so the scored run must use v2. Pass/fail was always decided by code, so the worst case had been inflated criterion scores.
- **The untrusted-data wording itself is not asserted by a test;** only the marker escaping is (`assessor.test.ts`).
- **No automated test for `submitSolution`, `retryAssessment` or the result page.** Server actions and pages are browser-checked only. This includes the upload guard added 2026-11-30 that counts an open live session as an attempt (`attemptsUsed`); the store-level limit under it is V3.
- **Store tests use the in-memory store.** The MongoDB path was not run for this record.
- **Not covered by the set:** real student work at scale, the four extra challenges from PR #34, authorship.
