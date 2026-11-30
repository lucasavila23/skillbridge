# ADR 0003: MongoDB Atlas through one cached client, with an in-memory fallback and atomic guarded updates

- **Status:** Accepted
- **Date:** 2026-11-29 (`2218a4a`); `users` 2026-11-30 (`a02d772`); `sessions` 2026-11-30 (`4ce4d5c`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

Runtime records are a **[Team decision]**: MongoDB Atlas, free tier, because "each submission, assessment, review and certificate is one document" ([specs/tech-stack.md](../../specs/tech-stack.md)). Challenges, rubrics and ground truth stay as files in the repo. The certification design adds: "Use a cached client for serverless" ([design](../superpowers/specs/2026-11-12-certification-feature-design.md)). Three other constraints shaped the code:

- Tests and agents must never touch shared data ([AGENTS.md](../../AGENTS.md) rule 3).
- The free tier caps connections (500), so each serverless instance must reuse one client.
- Double clicks and retries must not issue two certificates, change a decided review or submit a session twice.

## Decision

1. **One client per server process**, memoised on `globalThis` (`src/lib/db.ts:17–33`), with `serverSelectionTimeoutMS: 8000`. A failed connect is *not* cached, so the next request retries (`db.ts:29–32`, `40–43`).
2. **Narrow interfaces, not the driver.** `Coll`, `Users` and `Sessions` (`db.ts:7–15`, `108–114`, `161–172`) expose only the operations the app uses.
3. **In-memory fallback when `MONGODB_URI` is unset** (`db.ts:44`, `144–156`, `212–245`): a `Map` per collection with just enough filter semantics (dotted-path equality and `$exists`, `db.ts:64–94`). Used by unit tests, local runs and demos. Demo records are seeded only outside production, or with `SEED_DEMO=1` (`store.ts:136–137`).
4. **Indexes created on connect** (idempotent `createIndex`):
   - `submissions`: unique `resultToken`; unique sparse `certificate.token`; `{email, challengeId}`; `{review.status, createdAt}` (`db.ts:49–54`)
   - `users`: unique `email`; unique sparse `publicId` (`db.ts:121–124`). A duplicate-key error `11000` maps to `EMAIL_TAKEN` (`db.ts:131–138`).
   - `sessions`: `{email, challengeId, startedAt: -1}` (`db.ts:183`)
5. **Guards live in the update filter, so check and write are one atomic operation:**
   - `decideReview`: only `{assessment.decision: "pass", review.status: "pending"}` matches (`store.ts:86–90`).
   - `chooseCertification`: only an approved pass with `certification: {$exists: false}`; a second click matches nothing (`store.ts:100–109`).
   - `saveAssessment`: never overwrites a reviewed record (`store.ts:132`).
   - Autosave: one `updateOne` with `$set` files, `$inc` typedChars, `$push` + `$each` + `$slice` for events (cap 3,000) and snapshots (cap 200), filtered on `status: "active"` (`db.ts:174–175`, `190–203`).
   - `markSubmitted`: `{_id, status: "active"}` → `submitted` (`db.ts:205–206`). `finish()` uses it, so submitting is idempotent: the loser of a race reads the winner's `resultToken` (`session.ts:143–148`).

## Alternatives considered

Rejection reasons below are Rationale (engineering assessment) unless a row says it is a team decision.

| Alternative | Why rejected |
|---|---|
| PostgreSQL (Supabase/Neon) + ORM | Would fit too, but Atlas is the recorded team decision; each record is one nested document and Phase 1 needs no joins. |
| Mongoose | Schema layer and dependency for five operations; validation already happens at the trust boundary (`submission-rules.ts`, `session.ts`). |
| Read, check in code, then write | Races under double clicks; the atomic filter is shorter and correct. |
| `mongodb-memory-server` or a test container for tests | Downloads a MongoDB binary; slower and heavier than a `Map` that covers the five operations. |
| Transactions | Not needed: every invariant is a single-document update. |

## Consequences

**Good**

- No test or demo can write to Atlas unless someone sets `MONGODB_URI`.
- Certificate issue, review and submit are safe under double clicks; unit tests cover them (`store.test.ts`, `session.test.ts`).
- The free-tier connection cap is respected: one pool per warm instance.

**Bad / known limits**

- **The fallback is not MongoDB.** It supports only the filters `store.ts` uses; a new query operator silently behaves differently in memory. Behaviour that matters must also be checked against a real database ([docs/endpoints.md](../endpoints.md) records a memory + MongoDB check for `chooseCertification`).
- **Fallback in production.** If `MONGODB_URI` is missing on Vercel, data lives in one instance's memory and is lost; `/api/health` still says `ok` with `db: "memory"` ([ADR 0002](0002-vercel-hosting.md)).
- **Attempt limit races.** `createSubmission` counts then inserts (`store.ts:30–32`, marked `ponytail:`); two simultaneous submits can both pass the check.
- **`$slice` with a positive cap keeps the first N.** After 3,000 events or 200 snapshots, newer ones are dropped, not older ones.
- **`publicId` is read-then-write** (`actions.ts:104–107`): two concurrent first-time "make public" saves could assign two IDs, and the second would replace the first link.

## Implementation

`src/lib/db.ts` (whole file), `src/lib/store.ts`, `src/lib/session.ts:143–160`. Commits: `2218a4a` (persistence, health check, env template, 2026-11-29), `a02d772` (users, PR #35), `4ce4d5c` (sessions, PR #38).

## Revisit when

- Phase 2 adds teams and contributions: redo the data-model check the tech-stack record defers.
- Abuse of attempts appears: a unique `{email, challengeId, attempt}` index closes the race.
- Storage nears the 0.5 GB free-tier cap: move snapshots out of the session document.
