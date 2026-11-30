# Reviewer and certificate: validation

Version 1.0, 2026-11-30. Scenarios are in [requirements.md](requirements.md).

**Recorded run:** `cd prototype/web && npx vitest run` on 2026-11-30, branch `final-evidence` (the tree committed as `final`). Result: 11 files, 76 tests, all passed. Statuses below say "passed" only for tests in that run.

Status key: **passed** (ran, green) · **unrun** (defined, not yet run) · **manual** (checked by hand in a browser; not re-run for this file).

## Named cases

| Case | Scenario | Check | Status |
|---|---|---|---|
| V1 (V-C4) | S1 | Browser: signed out, `/reviewer*` redirects to login; wrong password refused. Code: every reviewer page and `reviewerDecision` call `requireReviewer()` (`src/lib/reviewer-auth.ts`). Recorded as "browser" in [endpoints.md](../../docs/endpoints.md). No unit test | manual |
| V2 (V-C3) | S2 | `src/lib/store.test.ts` › "V-C3: only an AI pass can be reviewed" › "a fail never enters review and cannot be approved" | passed |
| V3 | S3 | Browser: approve with an edited feedback box; queue empties; result page shows the edited feedback. Recorded as "browser" in [endpoints.md](../../docs/endpoints.md). The store tests store `feedbackFinal: "edited"` but do not assert it is shown | manual |
| V4 (V-C3) | S4 | `src/lib/store.test.ts` › "rejecting needs a reason" | passed |
| V5 (V-C3) | S5 | `src/lib/store.test.ts` › "a decided review cannot be changed"; "re-grading cannot overwrite a reviewed record" | passed |
| V6 (V-C1) | S6 | `src/lib/store.test.ts` › "V-C1/V-C2: fake door" › "refuses before approval, certifies once after, and a second click does nothing" (first half) | passed |
| V7 (V-C2) | S7 | Same test (second half: second click leaves the same certificate token; token resolves to the submission) | passed |
| V8 | S8 | `src/lib/store.test.ts` › "declining records the choice and issues nothing" | passed |
| V9 (V-C1) | S9 | `src/lib/store.test.ts` › "a rejected pass can never be certified" | passed |
| V10 (V-C5) | S10 | Browser: certificate fields present, opens logged out, unknown token → 404, `noindex` header. Recorded as "browser, e2e" in [endpoints.md](../../docs/endpoints.md). No automated e2e script is in the repo | manual |
| V11 | S11 | `src/lib/profile.test.ts` › "profile progress": "not started without submissions"; "failed with one attempt, out of attempts with two; best score kept"; "an approved pass wins over a later failed attempt, and a certificate wins over that"; "AI pass waiting for a person shows awaiting review". Sign-in redirect: browser | passed (progress); manual (redirect) |
| V12 | S12 | `src/lib/profile.test.ts` › "profile editing": "only accepts http(s) links on the right site"; "requires a name and reads the public checkbox". The `/u/[id]` 404 and the fields hidden: browser only | passed (input rules); manual (page) |
| V13 | S11 | Student sign-in guards `/me` and submitting: `src/lib/student-auth.test.ts` (4 tests: signed cookie round-trip, tampered or wrong secret rejected, fails closed with no secret, only same-site `next` paths) and `src/lib/passwords.test.ts` (5 tests) | passed |
| V14 (V-U2) | roadmap validation 3 | ≥ 30% and ≥ 2 approved students click "Certify for €15". Counted on `/reviewer/metrics` | unrun |

## Prompt injection

Not applicable to this sub-feature directly: the reviewer reads submitted files as a person, and no AI acts here. The AI-facing injection case is in [sub-feature 1](../2026-11-29-submit-and-ai-grading/validation.md) (V9). A reviewer can still reject a pass that tried to steer the grader.

## Ground truth

The certificate shows the grader's accuracy from the newest scored run. No scored run exists yet, so it says "not yet run". See [sub-feature 1 ground truth](../2026-11-29-submit-and-ai-grading/validation.md#ground-truth-v10).

## Coverage gaps

- **No automated test for reviewer auth (V1).** `passwordMatches` and `isReviewer` have no unit test; only browser checks.
- **No automated test for the certificate page (V10), the checkout page, or the result-page states.** Browser only.
- **Server actions are not unit-tested** (`reviewerDecision`, `chooseCertification`); the rules they call in `store.ts` are.
- **Store tests use the in-memory store.** [endpoints.md](../../docs/endpoints.md) says the MongoDB path of `chooseCertification` was also checked; that was not re-run for this record.
- **One shared reviewer password, fixed session value.** Rotating `SESSION_SECRET` is the only way to log reviewers out (marked `ponytail:` in code).
- **V14 has no data yet.** No user-test result is recorded.
