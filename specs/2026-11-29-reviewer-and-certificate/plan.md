# Reviewer and certificate: plan

Version 1.0, 2026-11-30. Follows the [build checklist](../../docs/superpowers/plans/2026-11-29-build-checklist.md) task G. Supersedes the [12 Nov design](../../docs/superpowers/specs/2026-11-12-certification-feature-design.md) on two points: a fake door instead of Stripe test mode, and the reviewer edits the AI feedback.

## Build steps

| # | Step | Delivered by |
|---|---|---|
| 1 | Reviewer auth (`reviewer-auth.ts`), login, queue, detail page, decision action; result page states; fake-door action; certificate page | `6fb06fa` (2026-11-29) |
| 2 | State rules in the store: only an AI pass is reviewable, reject needs a reason, decisions final, certify once; tests V-C1 to V-C3 | `6fb06fa`, MongoDB version and `store.test.ts` in `2218a4a` |
| 3 | Copy-link buttons; reviewer metrics page | `18ccaba` |
| 4 | Grader accuracy line on the certificate | `64ccc15` |
| 5 | Certificate `noindex`, security headers, 1.5 s delay on wrong reviewer password | `1cb1495` |
| 6 | Placeholder checkout page for the €15 fake door | `232738b` |
| 7 | Phase 1 merged to `main` | PR #32 `c8c5994` |
| 8 | Student accounts (email + password, salted scrypt) | PR #35 (`a02d772`, merged `e8be05c`) |
| 9 | Student profile `/me`, `/me/edit`, opt-in `/u/[id]` | PR #36 (`877aff3`, merged `c240d33`) |
| 10 | Result page shows the reviewer's feedback after review and after certifying | PR #37 (`4d09358`, merged `bf0bab8`) |
| 11 | Reviewer sees live-session integrity data | PR #38 (`bc57eaa`), see [sub-feature 3](../2026-11-30-live-coding-session/plan.md) |

## Still to do

- Run the certify-click measure (roadmap validation 3) with real students; record in `evidence-log/user-feedback.md`.
- Add an automated check for reviewer auth (V-C4) and the certificate page (V-C5).

## Review

Each step is a commit; the PR numbers above are the reviewed merges. Test results are in [validation.md](validation.md).
