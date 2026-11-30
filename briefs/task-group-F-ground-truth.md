# Task group F: ground truth and scored runs

**Goal:** about 20 sample submissions with human labels, and a scored run of the real grader against them.

**Files allowed:** `ground-truth/<challenge>/<sample>/` (agents may draft the samples), `src/lib/eval-score.ts` and its test, `scripts/eval.ts`, `evals/`. **Agents never write `ground-truth/labels.json`.**

**Limits:** the AI drafts sample code, never labels. Labels are committed before the first run. Never change labels to fit a run.

**Done-check:** V-B4: the run file shows at least 18/20 agreement, 0 false passes, and the injection sample fails 3 out of 3.

**Delivered:**
- F1 20 unlabelled samples: `18d2935`.
- F3 and F4 scorer and runner: `64ccc15`.
- F2 human labels: **partly done**. 10 `csv-validator` samples, by two external reviewers jointly (not blind); `order-totals` unlabelled.
- F5 first scored run: **done** 2026-11-30: 9/10, 0 false passes, injection failed 3/3, PASS ([run](../prototype/web/evals/runs/2026-11-30-19-07.json)).
- F5 scored run: **not done**. `evals/runs/` is empty.
