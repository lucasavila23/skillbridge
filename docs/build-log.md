# SkillBridge build log

**Updated 2026-11-29.** This log records what we did, what we are building and what is next. The diagram source is in [build-log.mmd](build-log.mmd); GitHub renders the copies below.

## What we are building

Phase 1 of the [roadmap](../specs/roadmap.md) is **certifying a student's skill on a challenge**:

1. The student picks a challenge.
2. The student submits code and a README.
3. The AI scores each rubric criterion, and code decides pass or fail.
4. A SkillBridge reviewer approves the pass and edits the feedback.
5. The student chooses to certify for €15. This is a fake door: no money changes hands.
6. The student shares a public certificate that recruiters can inspect.

Task list with specs and evals: [build checklist](superpowers/plans/2026-11-29-build-checklist.md).

## Timeline

```mermaid
timeline
  title SkillBridge Phase 1
  12 Nov : Feature chosen (AI-assessed certification) : Design + 10-task plan written
  27 Nov : Our constitution written (course helper) : Merged with Ariel's : Mission 0.6 · Tech stack 0.5 · Roadmap 0.7
  29 Nov : Build checklist (51 tasks, specs + evals) : Frontend built (8 pages) : Full flow tested in a browser
  30 Nov : Backend (Mongo, Gemini) : Ground-truth run : Deploy + final tag
  1–3 Dec : Demo
```

## Decisions that shaped the build

| Date | Decision | Why |
|---|---|---|
| 12 Nov | The feature is certification; a person approves every certificate | It tests the riskiest assumption; a human checks the AI |
| 12 Nov | Code decides pass/fail, not the AI | Prompt injection can only move scores, never the rule |
| 27 Nov | Companies set the challenge and rubric; the SkillBridge AI grades | The team's business model |
| 27 Nov | Example challenges written by the team, labelled as examples | No company has supplied one yet; the demo must be honest |
| 27 Nov | Gemini free tier, with Claude as fallback | Free; course-listed tool |
| 27 Nov | Fake door instead of Stripe | Stripe is not available; clicks measure willingness to pay |
| 27 Nov | AI drafts the feedback, the reviewer edits it | The reviewer is accountable for what the certificate says |
| 29 Nov | Next.js App Router + TypeScript + Tailwind, no component library | One repo, deploys to Vercel, fastest for 8 pages |
| 29 Nov | Cache Components off; server actions for every form | Every page reads per-request data; forms need no extra API code |

## What is built (29 Nov, branch `web-frontend`)

App: `prototype/web/`. Run it: `npm install && npm run dev`, then open http://localhost:3000. In dev, the reviewer password is `dev-reviewer`.

```mermaid
flowchart LR
  subgraph Student
    H["/ challenge list"] --> C["/challenges/[id]<br/>brief · rubric · submit form"]
    C -- "submitSolution()<br/>upload rules (V-A2)" --> R["/r/[token]<br/>private result"]
    R -- "chooseCertification()<br/>fake door €15 (V-C1, V-C2)" --> CERT["/c/[certToken]<br/>public certificate"]
  end
  subgraph Reviewer
    L["/reviewer/login<br/>password + signed cookie (V-C4)"] --> Q["/reviewer<br/>queue of passes"]
    Q --> D["/reviewer/[id]<br/>files · AI scores · edit feedback"]
    D -- "reviewerDecision()<br/>approve / reject (V-C3)" --> Q
  end
  Recruiter --> CERT
  STORE[("store.ts<br/>in-memory + demo seed")]
  C --> STORE
  R --> STORE
  D --> STORE
  CERT --> STORE
  MONGO[("MongoDB Atlas<br/>task B3/D3")]
  GEM["assessor.ts → Gemini<br/>task E1/E2"]
  EVAL["npm run eval<br/>ground truth ×3 · task F"]
  VERCEL["Vercel deploy<br/>task B2"]
  STORE -. "swap for" .-> MONGO
  R -. "grading" .-> GEM
  GEM -. "scored against" .-> EVAL
  H -. "hosted on" .-> VERCEL
  classDef todo stroke-dasharray: 5 5,fill:#fff7ed,stroke:#f59e0b;
  class MONGO,GEM,EVAL,VERCEL todo;
```

Solid boxes are built; dashed boxes are next.

| File | What it does |
|---|---|
| `challenges/csv-validator.json`, `order-totals.json` | Two example challenges with brief, rubric (4 criteria, 2 must-pass) and pass mark 11/16 |
| `src/lib/types.ts` | Challenge, Criterion, Score and Submission types (same shape as the planned Mongo document) |
| `src/lib/challenges.ts` | Loads challenges; the "example challenge" label |
| `src/lib/submission-rules.ts` | Upload rules: one README.md, ≤ 5 files, ≤ 100 KB, allowed extensions, UTF-8 text only |
| `src/lib/store.ts` | **Temporary** in-memory store + demo records for every page state; enforces review and fake-door state rules |
| `src/lib/reviewer-auth.ts` | Reviewer password (constant-time compare), HMAC-signed httpOnly cookie; fails closed in production without env vars |
| `src/app/actions.ts` | Server actions: submit, retry, certify/decline, reviewer login/logout/decision |
| `src/components/ui.tsx`, `forms.tsx` | Shared UI (cards, badges, rubric table) and the three forms |
| `src/app/**/page.tsx` | The 8 pages in the diagram |

### Demo links (dev, or `SEED_DEMO=1` in production)

| Link | State |
|---|---|
| `/r/demo-pending` | Grading |
| `/r/demo-unavailable` | Grading unavailable, retry |
| `/r/demo-failed` | Not passed |
| `/r/demo-awaiting` | Pass, awaiting review |
| `/r/demo-rejected` | Rejected by the reviewer |
| `/r/demo-approved` | Approved, showing the "Certify for €15" fake door |
| `/r/demo-certified` → `/c/demo-cert` | Certified, public certificate |

### How it was checked

- `tsc`, `eslint` and `next build` pass.
- Every route returns the right status: pages 200, unknown tokens 404, and `/reviewer` redirects to sign-in without the cookie.
- A real browser run (Playwright, headless Chromium) of the whole flow:
  1. No README → "Include exactly one README.md."
  2. A valid upload → the private result page.
  3. A wrong password is refused.
  4. Reject without a reason → error, and the reviewer's text is kept.
  5. Approve → the queue empties.
  6. "Certify for €15" → a certificate showing the reviewer's name.

### Bugs found and fixed while testing

1. **The store crashed on every data page.** The demo seed read a constant before it was declared. Fix: moved the constants first.
2. **Form data wiped on error.** After a rejected upload, the student's name and email disappeared; after a reviewer error, **their feedback edits were lost**. React 19 resets forms after an action. Fix: errors return the typed values, and the form keeps them.
3. **The reviewer buttons did not submit.** A button named `action` shadowed the form's `action` property. Fix: renamed it to `decision`.

## Not real yet (disclose until fixed)

- **Grading:** submissions stay on "Grading" until the assessor exists (tasks E1–E2).
- **Data:** the in-memory store resets on restart, and on Vercel each server instance has its own copy. MongoDB replaces it (B3/D3).
- **Accuracy:** the certificate and how-it-works pages don't yet show the ground-truth accuracy (E5, G5).
- **Hosting:** not deployed yet. Needs the Atlas, Vercel and Gemini accounts (A1, B2).

## Next

1. A1: create the Atlas, Vercel and Gemini accounts.
2. B2: deploy.
3. B3/D3: MongoDB repo with the same functions as `store.ts`.
4. E1/E2: `rubric.ts` and the Gemini assessor, wired into `submitSolution` and `retryAssessment`.
5. F: ground-truth samples, human labels, `npm run eval`.
6. H/J: security record, README links, backup recording, `final` tag.
