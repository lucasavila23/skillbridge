# ADR 0004: Student accounts with scrypt passwords and an HMAC-signed stateless cookie

- **Status:** Accepted. Supersedes the "Identity: No logins" row of [specs/tech-stack.md](../../specs/tech-stack.md) (Team decision 2026-11-12) and the placeholder sign-in of `4906f3c`.
- **Date:** 2026-11-30 (`a02d772`, PR #35)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

The tech-stack record chose **no logins**: name + email and unguessable links, because "logins are not needed to test the riskiest assumption" **[Team decision 2026-11-12]**. Then two features changed that:

- The student profile shows a student's history and certificates across challenges (PR #36).
- The live session needs an owner check on every autosave and hint call (PR #38).

A typed email proves nothing, so anyone could have read another student's progress or written into their session. On 2026-11-30 a placeholder "Continue with Google" sign-in (`4906f3c`) was replaced by real email + password accounts. Google OAuth and password reset are deferred to Phase 2 ([docs/endpoints.md](../endpoints.md) §6).

## Decision

**Passwords** (`src/lib/passwords.ts`), Node standard library only:

- `scrypt` with a random 16-byte salt and a 64-byte key, stored as `scrypt$<salt>$<hash>` in base64url (`passwords.ts:10–14`).
- Verification recomputes and compares with `timingSafeEqual` after a length check (`passwords.ts:16–22`).
- Length 8–200 (`passwords.ts:8`).
- **Unknown email:** login still runs one scrypt check against `DUMMY_HASH`, so "no account" and "wrong password" take the same time and get the same message (`passwords.ts:24–25`, `actions.ts:127–131`).
- **Every failure waits 1.5 s** before answering (`actions.ts:130`).

**Session** (`src/lib/student-auth.ts`): a stateless cookie `sb_student`.

- The value is `base64url(JSON{name, email}).HMAC-SHA256`, keyed by `SESSION_SECRET` (`student-auth.ts:14–18`).
- The MAC input carries a versioned prefix, `student.v2.` (`student-auth.ts:11–12`). Bumping it invalidates every older cookie; v2 retired the placeholder cookies, which had no account behind them. The prefix also separates student MACs from the reviewer MAC ([ADR 0005](0005-reviewer-shared-password.md)).
- `decode` rejects extra segments, compares in constant time and type-checks the payload (`student-auth.ts:20–33`).
- Flags: `httpOnly`, `secure` in production, `sameSite: "lax"`, 30 days (`actions.ts:65–71`).
- **Fail closed:** in production a missing `SESSION_SECRET` makes `encode` throw, so sign-in fails, and makes `decode` return null (`student-auth.ts:9`, `15`, `21`).
- The submitter's name and email come only from the cookie; form fields are ignored (`actions.ts:30–31`).
- `next=` redirects accept same-site relative paths only (`student-auth.ts:41–45`).

Accounts live in the `users` collection with a unique email index ([ADR 0003](0003-mongodb-atlas-with-memory-fallback.md)).

## Alternatives considered

Rejection reasons below are Rationale (engineering assessment) unless a row says it is a team decision.

| Alternative | Why rejected |
|---|---|
| NextAuth / Auth.js | Shines with OAuth providers, which are deferred. For email + password it adds a dependency and adapter config without removing any code we need. |
| Clerk (or another hosted auth) | A third party holding pilot students' identities, another account to create, and vendor UI; more than a pilot needs. |
| Server-side sessions table | Gives revocation, but costs a database read on every request and a cleanup job. A signed cookie needs no storage. |
| bcrypt / argon2 packages | Native or extra dependencies; `scrypt` is memory-hard and built into Node. |
| Keep "no logins" | Cannot protect profiles or live sessions (see Context). |

## Consequences

**Good**

- No new dependency; the whole auth core is about 70 lines, with unit tests (`passwords.test.ts`, `student-auth.test.ts`).
- No user enumeration through timing or wording at login.
- Stateless: works the same on every serverless instance.

**Bad / known limits**

- **No server-side revocation.** Logout deletes the cookie in that browser only (`actions.ts:138–141`); a copied cookie stays valid for up to 30 days. The only global kill switch is rotating `SESSION_SECRET` (it signs everyone out, reviewers included).
- **Sign-up reveals that an email exists** ("An account with this email already exists", `actions.ts:87–88`).
- **No per-IP or per-account rate limit.** The 1.5 s delay slows serial guessing, not parallel guessing ([specs/security.md](../../specs/security.md) §6.2).
- No password reset or email verification: an account can be created for an email the person does not own.
- The cookie stores the name; a name change re-issues it (`actions.ts:111–114`).
- scrypt runs with Node's default cost parameters; they are not tuned or benchmarked here.

## Implementation

`src/lib/passwords.ts:1–25`, `src/lib/student-auth.ts:1–45`, `src/app/actions.ts:58–141`, `src/lib/db.ts:116–157`. Commit `a02d772`, merged in PR #35 (`e8be05c`), 2026-11-30.

## Revisit when

- The pilot opens beyond invited students: add a per-IP limiter and email verification.
- Revocation is needed (lost device, abuse): add a `sessionVersion` per user, checked on decode.
- Google sign-in or password reset is built: reconsider Auth.js at that point.
