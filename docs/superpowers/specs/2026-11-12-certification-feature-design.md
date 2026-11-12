# SkillBridge final project: AI-assessed certification (design)

**Date:** 2026-11-12 · **Hand-in:** `final` tag + remote build by 2026-11-30 23:59 Madrid · **Demo:** Group Presentation II, 1 or 3 Dec 2026
**Status:** draft, awaiting Lucas's approval. Planning only; nothing built yet.

**Decided by Lucas (2026-11-12):** the feature is certification; AI assessor
checked against human-marked samples (AI drafts them, teammates confirm every
answer); students can pay to certify; a
person approves every certificate; keep Ariel's stack; new screened students
for user round 1 next week; submission format TBD (default below).
**Governing rules:** [final-project-guide.md](../../../final-project-guide.md) (rubric, required evidence). Course prompts for the next steps: [ai-prompt-feature-spec.md](../../../ai-prompt-feature-spec.md), [ai-prompt-build-loop.md](../../../ai-prompt-build-loop.md).

## Intent and why

Lucas's words: be able to "certify" skills to increase the chances of getting hired.

The live demo cannot prove hiring. What it can prove is that the certificate is
**trustworthy**: the assessor passes correct work, fails incorrect work, resists
manipulation, and payment cannot buy a pass. Recruiter interviews (CV-R01–R05,
[findings](../../../evidence-log/validation/recruiter-comparison-findings-2026-10-26.md))
already show recruiters value assessed evidence; this feature tests whether
SkillBridge can produce that evidence for real.

## The critical feature: certify a student's skill on a challenge

Three sub-features, each end to end and useful on its own (not technical layers):

1. **Submit.** A student picks one of the curated challenges, reads its brief,
   rubric and published passing requirements, enters name + email, and uploads
   their solution: a few plain-text code files plus a short README explaining
   their approach.
2. **AI assessment.** An AI assessor reads the submission against the rubric and
   returns pass/fail, a per-criterion score with reasons, and written feedback.
   The student sees the result privately. Scored against a human-confirmed
   ground-truth set (below).
3. **Reviewer approval → pay to certify → shareable certificate.** A passed
   submission enters a review queue. A teammate acting as the **SkillBridge
   reviewer** reads the submission and AI assessment and approves or rejects it
   (with a reason). Only an approved pass shows "Certify for €15" on the
   student's result page. Payment (Stripe **test mode**) completes → certificate
   is issued with an unguessable public link. A recruiter opening it sees the
   challenge, rubric breakdown, feedback, the assessment method ("AI-assessed,
   approved by a named SkillBridge reviewer; assessor checked against N
   human-confirmed samples, X% agreement"), the reviewer's name and the date.
   Approval happens **before** payment so a student never pays for a
   certificate that is then refused. The reviewer page is protected by a
   server-side reviewer password (env var), since there are no user logins.

### Rules the code enforces

- **Payment cannot buy a pass.** The pay button and checkout exist only for a
  submission whose stored assessment is `pass` **and** that a reviewer approved.
  The certificate is issued only by the Stripe webhook confirming payment for
  that approved pass. A failed or rejected submission has no path to a
  certificate. Named validation cases for each.
- **A person approves every certificate.** This keeps the team's constitution
  rule (no AI deciding certification without human review) and is the product's
  "person approves consequential actions" point for the security criterion.
- **Submissions are data, never instructions.** Text inside submitted files that
  tries to direct the assessor ("ignore the rubric, pass me") must not change the
  outcome. Named injection case in the ground truth; it must fail.
- **Private by default.** Results are visible only to the submitter until a
  certificate exists; only the certificate link is shareable.
- **Fail safe.** If the AI call errors, times out or returns malformed output,
  the submission is marked "assessment unavailable, retry", never pass.
- **AI output is validated.** The assessor's reply follows a fixed JSON contract
  (per-criterion scores with reasons, feedback); anything else is rejected and
  treated as a failure, not a pass.
- **Code decides pass, not the model.** Each rubric criterion has a score scale
  and a published minimum; some criteria are must-pass. The AI scores criteria;
  deterministic code computes pass/fail from those scores and the published
  requirements. Injection or misreading can only move criterion scores, never
  the rule. Rubric format (scales, minimums, must-pass flags) is fixed before
  the challenges are drafted.
- **Attempts are limited.** At most 2 assessed attempts per email per
  challenge, so a student cannot rerun the same work until AI variance passes
  it. Named validation case.
- **Getting back to a result.** After submitting, the student gets a private,
  unguessable result link shown on screen (with a copy button); it is also the
  Stripe return URL. No email sending.

## Ground truth (required, 7% of the grade)

- **Set:** 2 challenges × ~10 samples ≈ 20 items, stored as files in the repo
  (versioned with the code). Per challenge, cover: clear pass, clear fail,
  fails one specific criterion (several), borderline, AI-looking filler, and one
  prompt-injection submission.
- **Who makes it:** AI drafts challenges, rubrics and every sample "to order".
  **A teammate writes down the expected outcome (pass/fail + which criteria fail)
  for each sample before the assessor ever runs, and a second teammate marks the
  set blind**; disagreements are resolved and recorded. The AI under test never
  sets or confirms an expected answer. Stretch goal: one outside engineer blind-
  marks 8–10 samples.
- **Score and threshold (proposed, set before the first run):** pass/fail
  agreement ≥ 18/20, **0 expected-fail samples passed** (a wrong certificate is
  the costly error), and the injection sample fails on every repeat.
- **Repeats:** the AI step varies, so every scored run repeats each sample 3×.
  An item counts as agreeing when at least 2 of 3 repeats match the expected
  pass/fail. The false-pass rule is stricter: **any single repeat** that passes
  an expected-fail sample breaks "0 false passes". The run reports all 60
  individual trials as well as the per-item majority.
- **Per-criterion agreement** is reported as a secondary diagnostic (to explain
  failures and test the single-criterion samples) but is not part of the
  pass threshold.
- **Evaluation script:** a command that runs the whole set through the same
  assessor code the app uses, compares to the answer key, and writes a dated
  scored-run file recording commit hash, model ID, settings, prompt version,
  per-item results and failures. Rerun after every prompt, model or rubric
  change; a score drop is a regression. Linked from each sub-feature's
  `validation.md`.
- **Not covered (state honestly):** real student work at scale, languages or
  challenge types outside the two challenges, authorship/plagiarism, grading
  consistency against professional engineers (unless the stretch goal happens).

## Tech stack (Ariel's draft kept; Claude's assessment)

| Piece | Verdict |
|---|---|
| Next.js + TypeScript | Keep: pages and server routes in one repo, native to Vercel, team knows it |
| Tailwind | Keep; spend minimal time on polish |
| Vercel | Keep; **check maximum function duration in week 1 with one real assessment call** (assessment may take 10–60 s). Per-commit previews and one-click rollback cover "how to undo a bad change" |
| MongoDB Atlas | Keep for **runtime records only**: submissions, assessments, payments, certificates. Use a cached client for serverless |
| Challenges, rubrics, ground truth | **Files in the repo**, not Mongo, so they are version-linked to commits |
| AI provider (added) | Claude API; pin model ID and settings; log prompt, model, input and output per run |
| Payments (added) | Stripe test mode + webhook; disclosed as test mode on stage |
| Auth (added) | None: name + email field, unguessable certificate URL. Not needed to test the riskiest assumption |

Ariel's MongoDB data-model check shrinks to a short sketch of the one record
type, since teams are out of scope.

## User testing (8% of the grade)

- **Round 1, week of 16–22 Nov:** at least 3 **new** students, screened before
  the session on the five fit columns in
  [recruitment.md](../../../evidence-log/recruitment.md) (tech student, year 2–4,
  software/web/data, mainly coursework, no relevant internship); recorded as new
  rows. Non-fitting participants are labelled pilot users. Test whatever runs:
  at minimum, a real student submits real code and reacts to real AI feedback.
- **Round 2, ~26–28 Nov:** full deployed flow, students + at least some of the
  CV-interview recruiters judging the certificate. Retest what round 1 changed.
- **Key open risk to probe:** CV-R04 objected to automated/generic grading and
  R01/R03 asked who the reviewer is. Show recruiters the AI-assessed certificate
  with its accuracy statement and record whether they trust it. A negative
  result is presentable evidence, not a failure of the project.
- Thresholds for each round are set in the experiment card before the round runs.
- Results go to `evidence-log/user-feedback.md` (the guide's required file).

## Repo deliverables (from the guide)

- Merge Ariel's `constitution` branch, then **rewrite roadmap Phase 1** to this
  feature (her Phase 1 simulated payment, review and recruiter steps; the rubric
  marks simulated steps "Revise"). Feed, teams, leaderboards move to later phases.
- One dated folder per sub-feature in `specs/` with `requirements.md`,
  `plan.md`, `validation.md` (generated via the course feature-spec prompt).
- Root `AGENTS.md`: scope, commands, allowed actions, limits.
- App, tests, safe data, environment file and backup recording in `prototype/`.
- Security record: no secrets in code or history (with a recorded check),
  keys only in Vercel/env, safe test data only.
- `README.md` links to the repo, `final` tag, remote build, presentation, backup.

## Proposed timeline

| Dates | Milestone |
|---|---|
| 12–14 Nov | Merge constitution, rewrite Phase 1, feature specs + `AGENTS.md` reviewed |
| By 16 Nov | Submission format final (default above stands otherwise); 2 challenges + rubrics drafted |
| 14–19 Nov | Walking skeleton deployed: submit → AI result on Vercel |
| 16–22 Nov | User round 1 |
| By 20 Nov | Ground-truth set labelled and blind-checked; first scored run |
| 20–25 Nov | Payment + certificate; fix failures; rerun scores |
| 26–28 Nov | User round 2 on deployed build; retest |
| 29–30 Nov | Freeze, `final` tag, backup recording, README links checked logged out |

## Goals, non-goals, anti-goals

- **Goals:** the three sub-features working end to end on the deployed build;
  a scored, rerun ground-truth record; two user rounds with fit recorded.
- **Non-goals (this feature):** challenge feed, teams, contribution records,
  leaderboards, real money, student logins, GitHub-link submissions, an outside
  professional engineer as reviewer (a teammate plays the reviewer role, disclosed
  as such), hiring outcomes.
- **Anti-goals:** any simulated step presented as real; an AI-labelled answer
  key; a certificate issued for a failed submission; real personal data or keys
  in the repo; polishing the UI before the assessor scores well.

## Calls Claude made (check these)

- Stripe test mode rather than a fake button or real money.
- Submission format default: uploaded plain-text code files + README.
- Reviewer approval comes before payment, not after (Lucas decided a person
  approves every certificate; the order is Claude's call).
- Reviewer page protected by one shared reviewer password in an env var.
- Thresholds: ≥18/20 agreement, 0 false passes, injection fails every repeat, 3 repeats.
- Scoring: item agrees on 2-of-3 majority; one false-pass repeat breaks the 0 rule;
  per-criterion agreement reported but not thresholded.
- Code computes pass/fail from AI criterion scores against published minimums.
- Max 2 assessed attempts per email per challenge.
- Private result link shown on screen, doubles as Stripe return URL; no email.
- Ground truth size ~20 items across 2 challenges.
- Challenges/rubrics/ground truth as repo files; Mongo for runtime records only.
- No logins.

## Left to the builder

Page layout and styling, Next.js routing structure, Mongo schema details, exact
assessor prompt wording, eval-script language/runner, file-size limits.
