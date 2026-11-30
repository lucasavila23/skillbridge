# Roadmap

Version 0.8, 2026-11-30. Updates Current behaviour for the final build. v0.7 (2026-11-27) merged v0.6 with the constitution session.

## Current behaviour

As of 2026-11-30 (commit tagged `final`), live at https://skillbridge-jade-rho.vercel.app. Each line names its validation status; a line is only "works" when its named cases ran. [Team decision]

- **Submit and AI grading** works end to end: a signed-in student uploads code and a README (or submits from a live session), Gemini grades it against the published rubric, and a retry never uses an attempt. Unit tests pass (76/76); the full flow was also run by hand in a browser with real Gemini on 2026-11-30, with no committed e2e script ([validation](2026-11-29-submit-and-ai-grading/validation.md)). **Accuracy against ground truth:** 9 of 10 human-labelled `csv-validator` samples agree, with 0 false passes and the injection sample failing 3/3, meeting Phase 1 validation 1 on that challenge ([run](../prototype/web/evals/runs/2026-11-30-19-07.json), [labelling record](../prototype/web/ground-truth/README.md#labelling-record-2026-11-30)). `order-totals` is still unlabelled.
- **Reviewer and certificate** works end to end: a reviewer approves or rejects every pass with feedback; the student then chooses "Certify for €15" (fake door, no charge) and gets a public certificate; profiles at `/me` and `/u/[id]` ([validation](2026-11-29-reviewer-and-certificate/validation.md)).
- **Live coding session** works end to end: one timed 90-minute sitting with a multi-file editor, in-browser Python, an AI helper that gives hints but not solutions, a camera-on check (nothing recorded) and an integrity log of pastes, tab switches and camera-off time that the reviewer sees ([validation](2026-11-30-live-coding-session/validation.md)). Added because authorship was the strongest student pain (14/17) and Phase 1 did not address it; the log is a signal for the reviewer, not proof of authorship. [Team decision 2026-11-30]
- **Phase 1 validations 2 and 3** ran once on 2026-11-30 with 5 pilot users (computer-science students, not IE): completion 4/5, meeting the bar exactly; certify clicks 3/5 = 60%, weak evidence because the fake door was disclosed upfront and one click was a courtesy. "Can explain that payment cannot buy a pass" was not asked. The two usability fixes it found (a review-status tracker and a camera explanation before the browser prompt) are planned, not in this build; round 2 retests them ([user-feedback.md](../evidence-log/user-feedback.md)). [Evidence-supported, weak]

## Phase 1: Certify a student's skill on a challenge (detailed)

Goal: a student picks an example company challenge, submits code and a README, gets an AI grade against the rubric, and, after a SkillBridge reviewer approves the pass, chooses whether to certify for €15 and shares a certificate a recruiter can open. [Team decision 2026-11-12 and 2026-11-27; replaces v0.6's simulated seven-step walkthrough]

Tests: students will pay for a certified result because employers treat it as credible evidence. [Evidence-supported: [riskiest assumption](../evidence-log/assumptions.md#riskiest-assumption)] Phase 1 measures real grading accuracy and a real choice to pay (fake door), not actual payment or hiring. [Team decision]

Features: submit a solution; AI grading scored against a human-labelled ground-truth set; reviewer approval, fake-door certification and a shareable certificate. Every step runs for real; the only labelled stand-ins are the team-written example challenges and the no-charge payment. [Team decision]

Validation: **Certification works and is wanted**, all three must hold:
1. AI grade matches human labels on ≥ 18 of 20 ground-truth samples, with 0 wrong passes. [Team decision 2026-11-12]
2. ≥ 4 of 5 target students complete the flow without facilitator help or blocking errors, and can explain that payment cannot buy a pass. [Team decision, v0.6]
3. ≥ 30% of students with an approved pass, and at least 2 students, click "Certify for €15". [Team decision: [experiment card](../evidence-log/experiment-card.md); minimum count AI-proposed 2026-11-27]

## Later phases (outline)

- **Phase 2: Portfolio across multiple challenges, with a challenge feed and teams.** Students browse a feed of challenges, participate solo or in a small team with an individual contribution record, and collect verified results on a profile they control. Tests whether students return and whether review quality holds at workable cost. [Team decision 2026-11-11 and 2026-11-27] **Validation: second real challenge completed.** At least 3 of the original students complete a second challenge within 30 days of it becoming available and receive an individually reviewed result. [Team decision: proposed minimum]
- **Phase 3: Evidence used in real hiring.** Employers set challenges for specific roles, inspect shared certificates, shortlist and invite candidates to interviews. Tests whether the evidence affects actual hiring and whether employers pay and return. [Team decision] **Validation: evidence-informed interview invitation.** One documented interview invitation for a real candidate and vacancy after the employer reviews their certificate. This shows one instance of hiring use, not causal uplift. [Team decision: proposed minimum]

## Not in this prototype

- **Real payments:** fake door only until a payment provider is set up. [Team decision 2026-11-27]
- **An open marketplace:** no unrestricted company posting, automatic team matching or personalised recommendations. [Team decision]
- **Fully automated certification:** no AI deciding certification, authorship or rankings without human review. [Team decision]
- **A complete recruitment system:** no scheduling, CRM, offers, contracts or payroll. [Team decision]
- **Paid client-project delivery:** reopens the earlier business model. [Team decision]
- **A learning platform:** no courses, tutoring, prizes or elaborate gamification. [Team decision]
- **Expansion infrastructure:** no mobile apps, LinkedIn/ATS integrations, enterprise admin or subscriptions. [Team decision]
- **Formal accreditation or employment guarantees.** [Team decision]
- **Leaderboards:** purpose, fairness, visibility and consent undecided; not placed in a phase. [Missing]

**Scope rule:** a feature belongs only if it helps users complete the journey or helps measure completion, payment, credibility, repeat participation, review cost or hiring use. Everything else waits. [Team decision]

## Open alignment

- The [experiment card](../evidence-log/experiment-card.md) and the 11 Nov evidence notes say SkillBridge owns requirements; the 2026-11-27 decision gives companies the challenge and rubric. Align those files separately. [Contradictory]
- Willingness to pay has conditional interview support; the 2026-11-11 report of repeated student interest still needs linked source records. [Missing]
- Phase 1 does not verify authorship, the strongest student pain (14/17). The live session's integrity log is a first signal, not verification. [Partly addressed 2026-11-30]
