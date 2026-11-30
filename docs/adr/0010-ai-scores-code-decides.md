# ADR 0010: The AI scores, code decides, a person approves

- **Status:** Accepted
- **Date:** 2026-11-29 (first commit `4e98f02`); principle recorded earlier as a team decision on 2026-11-11, 2026-11-12 and 2026-11-27 ([`specs/tech-stack.md`](../../specs/tech-stack.md), "AI Fit Decision")
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

SkillBridge issues a certificate that says a student can do a piece of technical work. A wrong pass is the costly error: it puts our name on a skill the student does not have. LLM output varies between calls, can be steered by text inside the submission, and sometimes breaks format. The [certification design](../superpowers/specs/2026-11-12-certification-feature-design.md) says "Code decides pass, not the model" and "Fail safe". [`AGENTS.md`](../../AGENTS.md) rule 5: "The model never decides... Do not move that decision into a prompt."

## Decision

1. The model returns one integer score and a one-sentence reason per rubric criterion, plus draft feedback, through a Gemini JSON response schema. The prompt tells it explicitly: "Do not decide pass or fail; that is computed separately."
2. `validateScores()` accepts the reply only if every criterion appears exactly once, each score is an integer in `[0, maxScore]` and each reason is non-empty. Anything else, or empty feedback, becomes `unavailable`. It is never a pass.
3. `decide()` computes pass/fail in code: every must-pass criterion at or above its `minScore`, and the total at or above `passMark`.
4. An AI pass enters a review queue. A reviewer approves or rejects it (a reason is required to reject) and edits the feedback. A certificate can only be chosen for a submission whose review is `approved`.

## Alternatives considered

- **Let the model output pass/fail directly.** Rejected. The decision would inherit the model's variance and could be moved by prompt injection. The published rule (minimums, must-pass) could not be audited or tested.
- **Model gives one holistic score, code applies a threshold.** Rejected. A single number hides which criterion failed, so we could not enforce must-pass criteria or explain a fail to the student.
- **Auto-certify on an AI pass, human review only on appeal.** Rejected. The team's boundary (v0.4, kept in v0.5) is that no AI decides certification without human review.
- **Repair or partially accept a malformed reply.** Rejected. A guessed score could turn into a false pass. Fail-safe `unavailable` plus a free retry ([ADR 0011](0011-gemini-as-grader.md)) costs less.

## Consequences

Good:
- Injection or misreading can only move criterion scores. It cannot change the rule, and a person still approves.
- The rule is plain code with unit tests (V-B1, V-B2), and the same `assess()` runs in the app and in the eval harness ([ADR 0013](0013-ground-truth-evaluation.md)).
- Students see per-criterion reasons, not an opaque verdict.

Bad / known limits:
- Code only checks the shape and range of scores. A well-formed but wrong score still drives the decision. Accuracy has to be measured ([ADR 0013](0013-ground-truth-evaluation.md)), and the reviewer is the backstop.
- Every pass costs reviewer time. That caps throughput at reviewer capacity.
- AI fails are not reviewed: `saveAssessment` only queues passes. A false fail reaches the student without a human check (they keep their second attempt).
- `decide()` defaults a missing must-pass score to 0. `validateScores()` already rejects missing criteria, so this is defence in depth, not a reachable path.

## Implementation

- `src/lib/assessor.ts:15-32` prompt (line 22: "Do not decide pass or fail"); `:34-52` response schema with `criterionId` enum and `INTEGER` score; `:104-132` `assess()`, where any invalid output → `unavailable` (`:117-118`) and the decision comes from `decide()` (`:123`).
- `src/lib/rubric.ts:4-16` `validateScores()`; `:19-24` `decide()`.
- `src/lib/store.ts:129-133` `saveAssessment()` puts a pass into `review.status: "pending"`; `:74-91` `decideReview()` changes only a pending review of a pass (atomic filter); `:93-110` certificate only for `review.status: "approved"`.
- Tests: `src/lib/grading.test.ts`.
- Commits: `4e98f02` (rubric rule, assessor, tests), `6fb06fa` (reviewer flow). Merged via the integration branch `074d144` (PRs #23–#31) and PR #32 (`c8c5994`).

## Revisit when

- The scored ground-truth run ([ADR 0013](0013-ground-truth-evaluation.md)) shows false passes, or reviewers overturn a meaningful share of AI passes.
- Review volume outgrows reviewer capacity. Then consider sampling reviews, never removing them for certificates.
- Companies write their own rubrics. Then the rubric format (scales, minimums, must-pass) needs validation at authoring time.
