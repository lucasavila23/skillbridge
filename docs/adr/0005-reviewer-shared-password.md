# ADR 0005: Reviewer access through one shared password and a separate strict cookie

- **Status:** Accepted
- **Date:** 2026-11-29 (`6fb06fa`, with the constant-time compare); 1.5 s failure delay added in `1cb1495` (2026-11-29)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

A SkillBridge reviewer approves or rejects every AI pass before a certificate can exist **[Team decision, AI Fit Decision in [specs/tech-stack.md](../../specs/tech-stack.md)]**. In the pilot the reviewers are the team itself, a handful of people. The tech-stack record lists "one reviewer password" under Identity **[Team decision 2026-11-12]**. The certification design names it among the "calls Claude made (check these)": "Reviewer page protected by one shared reviewer password in an env var" ([design](../superpowers/specs/2026-11-12-certification-feature-design.md)).

## Decision

**Password check** (`src/lib/reviewer-auth.ts`):

- One `REVIEWER_PASSWORD` environment variable.
- The input and the password are both hashed with SHA-256 and compared with `timingSafeEqual`, so length differences do not leak timing (`reviewer-auth.ts:12–17`).
- A wrong password waits 1.5 s (`actions.ts:164–168`).

**Cookie** (`sb_reviewer`), separate from the student cookie:

- The value is a fixed `HMAC-SHA256(SESSION_SECRET, "reviewer")` (`reviewer-auth.ts:19–20`).
- Flags: `httpOnly`, `secure` in production, `sameSite: "strict"`, `maxAge` 8 hours (`actions.ts:169–175`).
- Rationale (engineering assessment): `sameSite: "strict"` because reviewer actions change records and no reviewer flow starts from another site. The student cookie is `lax` so links from email or chat still arrive signed in ([ADR 0004](0004-student-accounts-scrypt-and-signed-cookie.md)).

**Enforcement and fail-closed:**

- `requireReviewer()` is the first call in every reviewer page and action (`reviewer-auth.ts:27–30`; `reviewer/page.tsx:12`, `reviewer/[id]/page.tsx:14`, `reviewer/metrics/page.tsx:11`, `actions.ts:185`).
- In production, missing `REVIEWER_PASSWORD` or `SESSION_SECRET` makes login impossible, never open (`reviewer-auth.ts:8–10`, `16`, `24`).
- Each decision records a typed reviewer name (`actions.ts:188–193`).

What a reviewer can change is bounded by the store, not the role: only a pending review of an AI pass, once (`store.ts:74–91`, V-C3).

## Alternatives considered

Rejection reasons below are Rationale (engineering assessment) unless a row says it is a team decision.

| Alternative | Why rejected (for the pilot) |
|---|---|
| Reviewer accounts (a `role` on `users`) | Needs an admin flow to grant the role and a per-person audit trail. Worth it only once reviewers are not the team. |
| Hosted auth with roles (Clerk, Auth0) | Same objections as in [ADR 0004](0004-student-accounts-scrypt-and-signed-cookie.md), plus role configuration outside the repo. |
| Vercel deployment protection or HTTP Basic Auth on `/reviewer` | Lives outside the app (platform setting or proxy), and gives the app no reviewer session to check in server actions. |
| Reuse the student cookie with a flag | Mixes two trust levels in one token and makes `lax` apply to reviewer writes. |

## Consequences

**Good**

- Zero setup for reviewers; about 30 lines of code; fails closed when misconfigured.
- Student and reviewer sessions cannot be confused: different cookies, different MAC inputs, different `sameSite`.

**Bad / known limits** ([specs/security.md](../../specs/security.md) §6)

- **No individual accountability.** The reviewer name is self-reported; anyone with the password can approve as anyone.
- **Revocation is all-or-nothing.** Removing one reviewer means changing the password *and* rotating `SESSION_SECRET`, which also signs out every student.
- **The session value never expires on the server.** It is the same for every reviewer and every login. The 8-hour limit is the browser's `maxAge` only; a copied cookie value stays valid until `SESSION_SECRET` rotates.
- **Only serial guessing is slowed.** The 1.5 s delay does not stop parallel guessing, and there is no lockout (`actions.ts:165`, marked `ponytail:`).
- The current password was shared in a team chat and is pending rotation (security.md §6.1).

## Implementation

`src/lib/reviewer-auth.ts:1–30`, `src/app/actions.ts:163–202`. Commits `6fb06fa` (reviewer flow) and `1cb1495` (login delay, endpoint checklist), both 2026-11-29, merged via PR #32.

## Revisit when

- Anyone outside the founding team reviews, or reviews have to be attributable to a person: per-person reviewer accounts with an audit log.
- The reviewer URL is shared beyond the team, or guessing appears in logs: per-IP lockout.
