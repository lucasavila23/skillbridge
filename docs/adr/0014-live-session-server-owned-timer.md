# ADR 0014: The live session is a server-owned timed sitting

- **Status:** Accepted
- **Date:** 2026-11-30 (`4ce4d5c`, merged in PR #38 `c7a12c4`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

Authorship was the strongest student pain (14/17 in the survey), and Phase 1 uploads did nothing about it. The team decided on 2026-11-30 to add a HackerRank-style timed session ([requirements](../../specs/2026-11-30-live-coding-session/requirements.md)): one 90-minute sitting, no pause, no extra time. The browser cannot be trusted with the clock, and students lose connections, close tabs and switch devices. A sitting also has to fit the existing rule of at most 2 graded attempts per challenge.

## Decision

- **The server owns the deadline.** `startOrResume` stores `startedAt` and `deadline = startedAt + 90 min` in the `sessions` collection. The browser only displays a countdown to that stored deadline.
- **30 s grace.** `expired()` is `now > deadline + 30 s`. Saves arriving in that window still count ("slow network at the buzzer"). The integrity summary ends at `min(now, deadline + grace)`.
- **Resume, don't restart.** Starting again while the latest session for that challenge is active and not expired returns the same session id.
- **Auto-submit on expiry, from both sides.** The browser submits at 0:00. On the server, any load of an expired active session (`loadOwned`, `startOrResume`) calls `finish()` first, so a student who never comes back is still submitted.
- **Starting uses an attempt.** Start is refused when graded submissions reach `MAX_ATTEMPTS` (2). `attemptsUsed` counts an active session as one, and `finish()` always creates a graded submission. The consent box says so.
- **Idempotent finish.** `markSubmitted` atomically moves `active → submitted` with a filter on `status: "active"`. Only the winning call creates the submission and grades it. A second call (double click, auto-submit racing a manual submit) gets the existing `resultToken`.

## Alternatives considered

- **Client-side timer only.** Rejected. Editing local state or the clock would buy extra time.
- **No grace period.** Rejected. A save in flight at 0:00 would be lost through no fault of the student.
- **Pause on disconnect, or a new session per visit.** Rejected. Pausing invites "disconnect to think". New sessions would give unlimited attempts. Exclusions: "No pause, no extra time."
- **Scheduled job (cron/queue) to submit expired sessions.** Rejected for the pilot, *Rationale (engineering assessment)*: submit-on-next-load needs no extra infrastructure on Vercel. The cost is that grading waits until someone opens the session (see limits).
- **Free practice sessions that don't count.** Not chosen. Each session is graded like an upload, so not counting it would bypass the attempt limit.

## Consequences

Good:
- The timing rule cannot be changed from the browser. Lost connections cost only unsaved seconds ([ADR 0019](0019-autosave-design.md)).
- Double submits are harmless.
- Live sessions and uploads share one attempt counter and one grading path ([ADR 0010](0010-ai-scores-code-decides.md)).

Bad / known limits:
- An abandoned session is only submitted and graded when the student next loads it (or starts again). Until then it sits `active` past its deadline. *(engineering assessment)*
- Grading runs inside the request that calls `finish()`, so that request waits for Gemini (up to 25 s).
- **Fixed 2026-11-30: an upload during an open session.** `finish()` marks the session submitted *before* `createSubmission` checks the attempt limit. Up to `67ebe4d` the upload path did not count an open session, so a student could use their last attempt with an upload while a session was open, and the later `finish()` would throw `ATTEMPT_LIMIT` and leave a submitted session with no submission behind its token *(engineering assessment; not observed in use)*. Now `submitSolution` refuses the upload when `attemptsUsed` (submissions + an active session) reaches `MAX_ATTEMPTS` (`actions.ts:40-42`). No unit test covers this guard.
- **Residual race:** an upload and a session finish at the same instant can both pass their checks. Check and insert are not one transaction (the same count-then-insert gap as in `store.ts`).
- The 90-minute length and the 2-attempt rule are constants, not per-challenge settings.
- Session tests use the in-memory store. The MongoDB path was not run for the validation record.

## Implementation

- `src/lib/session.ts:8` `SESSION_MINUTES = 90`; `:10` `GRACE_MS`; `:73` `expired()`; `:76-79` `attemptsUsed`; `:83-111` `startOrResume` (resume `:88-91`, attempt check `:92-93`); `:114-122` `loadOwned` auto-finishes; `:143-160` `finish()`.
- `src/lib/db.ts:161-172` `Sessions` contract; `:205-206` atomic `markSubmitted` (Mongo); `:239-244` in-memory equivalent.
- `src/app/actions.ts:40-42` upload refused when `attemptsUsed` ≥ `MAX_ATTEMPTS`; `:205-217` `startLiveSession`; `:220-234` `submitLiveSession`.
- `src/components/session/Workspace.tsx:173-201` client countdown and auto-submit; `src/components/session/CameraCheck.tsx:59` consent text.
- Test: `src/lib/session.test.ts:39` ("starts once, resumes..., submits once").
- Commits: `4ce4d5c`, `67f5486`; merged `a3459f1`, PR #38 (`c7a12c4`).

## Revisit when

- Sessions are abandoned often enough that late grading matters (add a scheduled sweep).
- Grading time approaches the function limit (grade in the background).
- Companies need different durations or attempt counts per challenge.
