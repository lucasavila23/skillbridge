# Submit and AI grading: plan

Version 1.0, 2026-11-30. Follows the [build checklist](../../docs/superpowers/plans/2026-11-29-build-checklist.md) tasks C, D, E and F. It supersedes the [12 Nov plan](../../docs/superpowers/plans/2026-11-12-certification-feature.md) where they differ: Gemini instead of Claude, no Stripe.

## Build steps

| # | Step | Delivered by |
|---|---|---|
| 1 | Rubric format, challenge loader, two example challenges (`csv-validator`, `order-totals`) | `6fb06fa` (2026-11-29), squashed into PR #32 `c8c5994` |
| 2 | `rubric.ts`: `validateScores()` and `decide()`; `assessor.ts`: prompt, JSON schema, Gemini REST call, demo grader; tests V-B1 to V-B3 | `4e98f02` "Add grading: rubric rule, Gemini assessor, demo grader, tests" |
| 3 | MongoDB store with attempt limit and private token; health check | `2218a4a` "Add MongoDB persistence, health check and env template" |
| 4 | Upload rules (`submission-rules.ts`), upload form, result page with retry | `6fb06fa`; browser-side checks and kept form input in `5ee78c4` |
| 5 | Ground-truth eval runner, scoring rule (`eval-score.ts`), accuracy shown on `/how-it-works` | `64ccc15`, `18d2935` (20 unlabelled samples, runner hardened) |
| 6 | Integration of PRs #23–#31 | `074d144` |
| 7 | Security headers, `noindex`, endpoint checklist | `1cb1495`, `c744ad4` |
| 8 | Pinned Gemini model, team grading walkthrough | `5495819`, `dd0b552`, merged `d125178` |
| 9 | Submit requires sign-in; name and email from the session | `4906f3c` (placeholder), then real accounts in PR #35 (`a02d772`, merged `e8be05c`) |
| 10 | Phase 1 merged to `main` | PR #32 `c8c5994` |
| 11 | Four more challenges with strong and weak samples | PR #34 (`0f03d64`, merged `b9cd94f`) |
| 12 | Live-session submissions reuse the same upload rules and grader | PR #38 (`4ce4d5c`), see [sub-feature 3](../2026-11-30-live-coding-session/plan.md) |
| 13 | Old pages reload when a newer deploy changes server actions | PR #39 (`6586c3e`, merged `67ebe4d`) |
| 14 | Grading-prompt markers neutralised, test-first (`assessor.test.ts`); `PROMPT_VERSION` → `assessor-v2`. Uploads refused while an open live session holds the last attempt (no unit test). CI workflow added | fixed 2026-11-30, `final` commit |

## Still to do

- Teammate A writes `ground-truth/labels.json` (currently `[]`); teammate B labels blind. Commit before the first scored run. The AI must not write labels.
- Run `npm run eval` with a real `GEMINI_API_KEY`. Commit `evals/runs/<stamp>.json`. Link it from [validation.md](validation.md).
- If below threshold: change the prompt, bump `PROMPT_VERSION`, rerun. Never edit labels to fit.

## Review

Each step is a commit; the PR numbers above are the reviewed merges. Test results are recorded in [validation.md](validation.md), not here.
