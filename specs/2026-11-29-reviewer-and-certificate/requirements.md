# Reviewer and certificate: requirements

Version 1.0, 2026-11-30. Sub-feature 2 of [Phase 1](../roadmap.md#phase-1-certify-a-students-skill-on-a-challenge-detailed). Sources: [certification design](../../docs/superpowers/specs/2026-11-12-certification-feature-design.md), [build checklist](../../docs/superpowers/plans/2026-11-29-build-checklist.md) (task G, section 3), [endpoint checklist](../../docs/endpoints.md).

## Why

**Problem.** A certificate is only worth paying for if a recruiter believes it. In the [recruiter CV comparison](../../evidence-log/validation/recruiter-comparison-findings-2026-10-26.md) all five respondents said they would shortlist the profile with the SkillBridge evidence added (3 said it changed their decision, 2 that it supported it); formal status is inconclusive because screening and the exact material shown are unconfirmed. Their trust conditions shape this sub-feature ([findings](../../evidence-log/validation/recruiter-comparison-findings-2026-10-26.md#findings-and-consequences)):
- Reviewer provenance matters and automated or generic grading is distrusted (R01, R04). Hence a human reviewer approves every AI pass, edits the feedback, and is named on the certificate.
- All five answers on impact cite work, contribution, rubric or engineer feedback, and R01/R04 discount numbers alone. Hence the certificate shows per-criterion rubric scores and the reviewer's final feedback, not just a total.
- Payment must not buy a pass (R02, R05; also V2-S01: "if the money is what gets you the certificate rather than the work, then it's worthless", [Q11](../../evidence-log/validation/v2-interviews-2026-10-12.md#v2-s01-q11)). Hence "Certify" is offered only after an approved pass.

**Willingness to pay.** The only direct evidence is stated and conditional: one student would pay €15 "if I'd already done the work and the feedback was real — an actual engineer wrote it, not generated" ([V2-S01 Q10](../../evidence-log/validation/v2-interviews-2026-10-12.md#v2-s01-q10); [claims changed](../../evidence-log/validation/claims-changed.md) row 7). The survey never asked about paying ([survey summary](../../evidence-log/validation/survey-summary-2026-10-12.md)). Hence a fake door at the [experiment card's](../../evidence-log/experiment-card.md#hypothesis) €15 test price: it records a real choice without taking money, and feeds roadmap validation 3 (≥ 30% of approved passes, and at least 2 students, click "Certify for €15").

**Why each scenario exists.**
- S1: only the team may approve; an open reviewer page would let anyone mint certificates.
- S2: the human checks AI passes; a fail or an outage never reaches a person, so the AI cannot be overruled into a pass.
- S3: engineer-written, specific feedback is what the student said makes €15 worth it ([Q10](../../evidence-log/validation/v2-interviews-2026-10-12.md#v2-s01-q10)).
- S4: a rejection without a reason gives the student nothing to act on.
- S5: a certificate is only credible if the decision behind it cannot be changed afterwards.
- S6: payment cannot buy a pass.
- S7: a double click must not issue two certificates or count as two "yes" answers in the funnel.
- S8: "No thanks" is the other half of the willingness-to-pay measure.
- S9: a person's rejection must be final, whatever the AI said.
- S10: the certificate is the artefact the recruiter sees; it must show the evidence they asked for and nothing private.
- S11: students need to see where they stand per challenge and what to do next.
- S12: public results are opt-in; a public bad score is "worse for me than not doing it at all" ([V2-S01 Q8](../../evidence-log/validation/v2-interviews-2026-10-12.md#v2-s01-q8); [claims changed](../../evidence-log/validation/claims-changed.md) row 8).

**Relies on:** [ADR 0003](../../docs/adr/0003-mongodb-atlas-with-memory-fallback.md), [ADR 0004](../../docs/adr/0004-student-accounts-scrypt-and-signed-cookie.md), [ADR 0005](../../docs/adr/0005-reviewer-shared-password.md), [ADR 0006](../../docs/adr/0006-capability-urls-and-public-profile.md), [ADR 0007](../../docs/adr/0007-typescript-strict-and-vitest.md), [ADR 0010](../../docs/adr/0010-ai-scores-code-decides.md).

## User outcome

A SkillBridge reviewer checks every AI pass and approves or rejects it, editing the AI feedback. Only after approval can the student choose "Certify for €15". The payment is a fake door: no charge, the choice is recorded. Certifying issues a public certificate link a recruiter can open. The student sees progress and certificates on `/me`.

## Scope

- Reviewer login `/reviewer/login`: one shared password (`REVIEWER_PASSWORD`), timing-safe compare, 1.5 s delay on a wrong password, signed httpOnly `sameSite=strict` cookie for 8 h. Fails closed in production if env vars are missing.
- Queue `/reviewer`: AI passes awaiting review, oldest first. Detail `/reviewer/[id]`: files, AI scores, feedback draft prefilled in an editable box, reviewer name, approve or reject.
- Decision rules (`store.decideReview`): only a pending review of an AI pass; reject needs a reason; one decision only, atomic; re-grading cannot overwrite a reviewed record.
- Result page `/r/[token]` after review: approved + fake door, rejected + reason, certified + link. Shows the reviewer's final feedback.
- Fake door: placeholder checkout `/r/[token]/checkout` with disabled card fields and a "no charge" notice; server action `chooseCertification` records `certify` or `decline` once.
- Public certificate `/c/[token]`: separate token from the result link; student name, challenge, date, rubric scores, reviewer feedback and name, method, grader accuracy (or "not yet run"); `noindex`; unknown token → 404.
- Student profile `/me` (signed in): progress per challenge, certificates, history; `/me/edit`; opt-in public page `/u/[id]`.
- Reviewer metrics `/reviewer/metrics`: funnel and the certify-click check (roadmap validation 3).

## Exclusions

- No real payment. No card data is collected.
- No company reviewers. A SkillBridge team member plays the reviewer, disclosed on the certificate.
- No per-reviewer accounts or per-IP lockout; one shared password.
- No email notifications.
- The AI never approves or certifies.

## Scenarios

**S1. Reviewer pages need the password.**
Given no reviewer cookie,
when someone opens `/reviewer`, `/reviewer/[id]` or `/reviewer/metrics`, or calls `reviewerDecision`,
then they are redirected to `/reviewer/login`. A wrong password is refused after a delay.

**S2. Only AI passes enter review.**
Given a submission the AI failed (or that is unavailable),
when a reviewer tries to approve it,
then it is refused. It never appears in the queue.

**S3. Approve with edited feedback.**
Given a pending AI pass,
when the reviewer enters their name, edits the feedback and approves,
then the review is stored as approved with that name and the edited feedback, and the item leaves the queue.

**S4. Reject needs a reason.**
Given a pending AI pass,
when the reviewer rejects without a reason,
then it is refused with "Give a reason for rejecting." With a reason, the rejection and reason are stored and the student sees them.

**S5. A decision is final.**
Given a reviewed submission,
when anyone tries to decide again or re-grade it,
then the stored review and AI decision do not change.

**S6. Certify only after approval.**
Given a submission that is not an approved AI pass,
when the student tries to certify,
then nothing is issued. The fake-door buttons show only for an approved pass with no previous choice.

**S7. One certificate per submission.**
Given an approved pass,
when the student clicks "Certify for €15" (even twice),
then exactly one certificate token is issued and the choice is recorded; no money is taken.

**S8. Declining is recorded.**
Given an approved pass,
when the student chooses "No thanks",
then the choice is recorded and no certificate is issued.

**S9. A rejected pass can never be certified.**
Given a rejected pass,
when the student tries to certify,
then it is refused.

**S10. Public certificate.**
Given a certificate token,
when anyone opens `/c/[token]` logged out,
then they see the name, challenge, date, rubric scores, final feedback, reviewer name and method statement, never the email. An unknown token gives 404. The page is `noindex`.

**S11. Student profile.**
Given a signed-in student,
when they open `/me`,
then they see per challenge: not started, failed, out of attempts, awaiting review, approved or certified, with the best score kept. Signed out, `/me` redirects to `/login`.

**S12. Public profile is opt-in.**
Given a student who has not made their profile public,
when someone opens `/u/[id]`,
then it gives 404. When public, it shows only issued certificates and safe links, never email, failed attempts or files.
