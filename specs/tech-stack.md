# Tech stack

Version 0.5, 2026-11-27. Status: preliminary, to be revisited. Merges v0.4 (2026-11-11) with the 2026-11-27 constitution session.

| Layer | Choice | Why | Status |
|---|---|---|---|
| Pages and server routes | Next.js + TypeScript, Tailwind for styling | One repo and one language for frontend and backend, shared types; the team knows it; native to Vercel | Team decision 2026-11-12 (confirms v0.4 proposal). TypeScript does not replace validating incoming data |
| Runtime records | MongoDB Atlas, free tier | Each submission, assessment, review and certificate is one document; shared hosted database simplifies setup | Team decision |
| Challenges, rubrics, ground truth | JSON and text files in the repo | Version-linked to commits, which the ground-truth runs require; curated, clearly labelled examples | Team decision 2026-11-12 and 2026-11-27 |
| AI grading | Gemini API, free tier (Google AI Studio); model version pinned at setup | Free; course-listed tool. AI scores criteria; code decides pass/fail | Team decision 2026-11-27 |
| Payment | Fake door: "Certify for €15" records the choice, certificate issued free | No payment provider available; measures willingness to pay without simulating a charge | Team decision 2026-11-27 |
| Identity | Student accounts (email + scrypt password, signed cookie); unguessable result and certificate links; one reviewer password | Progress and profiles need a stable identity. Supersedes "No logins" (Team decision 2026-11-12); see [ADR 0004](../docs/adr/0004-student-accounts-scrypt-and-signed-cookie.md) | Team decision 2026-11-29 |
| Hosting | Local development for everyone, then Vercel | Working local setup first; deploy on push, per-commit previews, one-click rollback | Team decision |

## Environment and run rules

- One Node 22 environment; one `package.json` with exact versions and a committed lockfile. [Team decision]
- Run locally with `npm run dev`; deploy from GitHub to Vercel. Exact commands land with the first feature. [TBD]
- Undo a bad change: promote the previous Vercel deployment, then `git revert`. [Team decision]
- Database and API keys stay server-side in environment variables, never in Git; tests never reset shared data. [Team decision]
- Every teammate has repository access and a coding agent that reads the project's Markdown. [Team decision: reported 2026-11-11, not tested per machine]

## Tools and accounts

- **MongoDB Atlas:** free tier, 0.5 GB storage and 500 connections ([limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/), checked 2026-11-11). Fallback: local MongoDB for development. Not created. [Missing]
- **Vercel:** [Hobby](https://vercel.com/docs/plans/hobby) is personal, non-commercial use only; [private-repository collaboration](https://vercel.com/docs/deployments/troubleshoot-project-collaboration) is restricted. Fallback: local run plus recorded backup demo. Not created. [Missing]
- **Gemini API:** free-tier rate limits; free-tier inputs may be used by Google, so send only safe test data. Fallback: the team's Claude API account (paid). Not created. [Missing]
- **GitHub and coding agents:** existing team access. [Team decision]
- Ownership: shared by the team, not assigned to one person. [Team decision 2026-11-27, replaces "project owner" in v0.4]

## Data-model validation

v0.4 flagged MongoDB suitability as unexplained. With teams moved to Phase 2, Phase 1 stores one record per submission (assessment, review, certification choice, certificate). Sketch that record before building; redo the full students/teams/contributions check before Phase 2. [Team decision; check not yet performed]

## Dependencies

- `package.json`; each package added only when a feature needs it, with version and licence checked. [Team decision]

## Blockers

- Atlas, Vercel and Gemini accounts not created; needed before the first deploy. Owner: team. [Missing]
- Untested: one Gemini grading call finishes within Vercel Hobby's function time limit and returns valid JSON. First check after deploy. Owner: team. [Missing]

## AI Fit Decision

AI scores each rubric criterion and drafts feedback. Code computes pass/fail from published minimums. A SkillBridge reviewer approves every certificate and edits the feedback; no AI decides certification, authorship or rankings without human review (v0.4 boundary kept). Submissions are data, never instructions. Accuracy is checked against a human-labelled ground-truth set. [Team decision 2026-11-11, 2026-11-12 and 2026-11-27]

## Architecture Decision Record log

No entries yet. Entries start with the feature specification: date, decision, why, rejected alternative, revisit if.

## Constitution checkpoint

- Superseded 2026-11-27: SkillBridge ownership of the rubric (companies set it), engineer-written feedback (AI drafts, reviewer edits), simulated payment (fake door), named account owner (team).
- Rejected: Stripe (not available to the team); Claude API as primary (paid; kept as fallback).
- Pending: account setup and the two untested assumptions above.
