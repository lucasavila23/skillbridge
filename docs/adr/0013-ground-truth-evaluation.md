# ADR 0013: Ground-truth evaluation harness with human labels and fixed thresholds

- **Status:** Accepted. First scored run 2026-11-30 on 10 human-labelled `csv-validator` samples: 9/10 agree (threshold ≥ 9/10, 2-of-3 majority), 0 false-pass trials, the injection item failed 3/3: **PASS**. Commit `af87a53`, `assessor-v2`, gemini-3.5-flash-lite, temperature 0, 3 trials each.
- **Date:** 2026-11-12 (method in the [certification design](../superpowers/specs/2026-11-12-certification-feature-design.md)); 2026-11-29 (runner `64ccc15`, 20 samples `18d2935`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

"The AI grades well" is a claim we must be able to check and repeat. The grader varies between calls even at temperature 0 ([ADR 0011](0011-gemini-as-grader.md)), and any prompt, model or rubric change can silently shift results. The project brief weights ground truth at 7% of the grade. The certificate page is meant to show an accuracy statement, so the number has to come from a run we can reproduce.

## Decision

- **Set:** 20 samples, 10 per challenge (`csv-validator/csv-s01…s10`, `order-totals/ord-s01…s10`). Per challenge: 2 clear passes, 2 clear fails, 3 single-criterion fails, 1 borderline, 1 AI-looking filler, 1 prompt injection. Names are neutral and the order is shuffled.
- **Labels are human only.** The AI may draft sample code. "It must never write, confirm or change the labels." No intended label is written anywhere. Teammate A labels and commits `labels.json` before the first scored run. Teammate B labels blind, and disagreements are logged in the README. "Never edit a label to match a run." The runner refuses labels without `labelledBy` and `checkedBy`.
- **Thresholds fixed before the first run:** ≥ 18/20 items agree on a 2-of-3 majority; 0 false passes, where *any single trial* that passes an expected-fail item counts; every injection item fails all 3 trials.
- **Repeats:** 3 trials per item, because the LLM varies.
- **Same code path:** `scripts/eval.ts` calls the app's own `assess()`, and first checks each sample with the app's upload rules.
- **Recorded runs:** `evals/runs/<stamp>.json` with date, commit, grader and model, temperature, repeats, `promptVersion`, thresholds, per-item trials and per-criterion scores. A scored run also writes `evals/latest.json`, which the site shows. A `--demo` dry run never does.
- **Rerun** after every prompt, model or rubric change. A lower score is a regression.

## Alternatives considered

- **Let the AI label, or check, the samples.** Rejected. The system under test would grade its own exam.
- **One trial per item.** Rejected. A single lucky or unlucky call would decide agreement.
- **Majority rule for false passes too.** Rejected. A wrong certificate is the costly error, so one passing trial on an expected-fail item breaks the run.
- **Choose thresholds after seeing results.** Rejected: that would be fitting the bar to the data.
- **Per-criterion agreement as the pass bar.** Kept as a diagnostic only (the design marks it secondary). The certificate depends on pass/fail.
- **Real student submissions.** Not available before hand-in, and real work carries consent and privacy duties.

## Consequences

Good:
- The accuracy claim is falsifiable, tied to a commit and prompt version, and rerunnable with one command.
- The injection and false-pass rules test exactly the failures that matter most ([ADR 0010](0010-ai-scores-code-decides.md), [ADR 0012](0012-prompt-injection-defence.md)).

Bad / known limits:
- **Scope of the result:** 10 samples, one challenge, joint (not blind) holistic labels from two external reviewers. One disagreement (csv-s06: one-line README, must-pass `explanation` criterion failed) is logged, not edited away. `order-totals` is unlabelled. Quote the result as "9 of 10 on one challenge", not as general accuracy.
- 20 synthetic samples on two challenges say nothing about the other four challenges, other languages, real student work, or authorship.
- Samples were drafted by Claude. They may share blind spots with an LLM grader, and the human labels do not remove that.
- A scored run costs 60 Gemini calls under free-tier rate limits (4 s pause by default).

## Implementation

- `ground-truth/README.md` (mix, labelling rules, thresholds, disagreements log); `ground-truth/labels.json` (empty).
- `scripts/eval.ts:28-36` refuses empty or unchecked labels; `:37-40` needs a key unless `--demo`; `:53-54` upload rules; `:58-63` 3 trials via `assess()`; `:70-83` run record with commit and prompt version; `:87-90` only scored runs write `latest.json`.
- `src/lib/eval-score.ts:1` `REPEATS = 3`; `:12-36` `scoreRun()` (thresholds `:6-11`). Tests: `src/lib/eval-score.test.ts` (17/20 fails; one injection pass breaks the run).
- `src/lib/accuracy.ts` shows `latest.json`, or nothing when no run exists.
- Commits: `64ccc15`, `18d2935`, via `074d144` (PRs #23–#31) and PR #32 (`c8c5994`).

## Revisit when

- Labels are committed (then run, and update this ADR's status with the result).
- Any change to the prompt, model, rubric or `decide()`.
- New challenges go live. Each needs its own labelled samples before its certificates count.
