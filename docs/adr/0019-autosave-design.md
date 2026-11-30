# ADR 0019: Autosave every 10 s plus a beacon on page hide, guarded on the server

- **Status:** Accepted
- **Date:** 2026-11-30 (server `4ce4d5c`, client `67f5486`; PR #38 `c7a12c4`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

A 90-minute sitting with no pause ([ADR 0014](0014-live-session-server-owned-timer.md)) must not lose work to a closed tab, a crash or a dropped connection. The save request is also the channel for integrity events ([ADR 0017](0017-integrity-log-not-video.md)). Saves are untrusted input that ends up graded, so they must obey the same rules as an upload. And a save can arrive after the session was submitted, from a second tab, a slow request or the page-hide beacon.

## Decision

- **Client:** save every 10 s when anything changed (files, queued events or typed characters). Force a save when the tab is hidden and before submit. On `pagehide`, send the same payload with `navigator.sendBeacon`. The request uses `keepalive: true`. Events and typed characters are removed from the local queue only after the save is acknowledged, so a failed save is retried with the next one. The status line shows Saving / Saved · time / Offline, retrying / Not saved.
- **Server (`POST /api/session/[id]/save`):** 401 when signed out, 404 when the session is not the caller's, **409 with `resultToken` once submitted** (the client then redirects to the result page), 400 for a bad body or invalid files.
- **Same rules as an upload:** `checkFiles()` runs the upload validator (`checkSubmission`: one README, ≤ 5 code files, ≤ 100 KB, allowed types, UTF-8). A save that breaks them is refused with the reason, and the last valid files stay.
- **Atomic, status-guarded write:** one Mongo `updateOne` filtered on `{ _id, status: "active" }` sets the files, `$inc`s `typedChars`, and `$push`es events (and a snapshot when due) with caps. If the session was submitted between the route's status check and the write, nothing matches and the route answers 400 "This session is already submitted."; the next save gets the 409. A save can never change a submitted session.

## Alternatives considered

- **Save on every keystroke / real-time sync (WebSocket).** Rejected, *Rationale (engineering assessment)*: Vercel functions do not hold sockets, and per-keystroke writes would multiply database load for no grading benefit.
- **Only save on submit.** Rejected: one crash loses the whole sitting.
- **Local storage only, upload at the end.** Rejected: lost if the device changes or the browser clears storage, and the server could not auto-submit an abandoned session ([ADR 0014](0014-live-session-server-owned-timer.md)).
- **Read-modify-write in application code.** Rejected: it races with `markSubmitted`. Putting the guard in the update filter makes it atomic (the same pattern as reviews and certificates in `store.ts`).
- **Lenient validation during the session, strict at submit.** Rejected: a different rule set would let a session reach submit with files that grading would refuse.

## Consequences

Good:
- At most about 10 s of typing is lost in a crash. Closing the tab usually loses nothing.
- One validator for uploads and sessions, and one guard against writes after submit.
- The 409 + `resultToken` response turns a stale tab into a redirect to the result.

Bad / known limits:
- `sendBeacon` only reports that the browser *queued* the request. The client treats a queued beacon as saved, so if that request then fails, its events are lost. *(engineering assessment)*
- Browsers cap beacon payloads (commonly around 64 KB) while files may total 100 KB. A large session's beacon can be refused. It is then not acknowledged, and the last 10 s save is what remains. *(engineering assessment, not measured)*
- A save with invalid files (for example the README renamed) is rejected as a whole, *including its events*, until the files are valid again. The events stay queued on the client and are not lost, but they reach the server late.
- Each save rewrites all files (≤ 100 KB). That is fine at one save per 10 s per student. *(engineering assessment)*
- The save route has no route-level test. Ownership and save logic are tested through `session.ts` (V4).

## Implementation

- `src/components/session/Workspace.tsx:20` `SAVE_EVERY_MS = 10_000`; `:78-86` payload/ack; `:87-113` `save()` (409 redirect `:101`); `:115-127` interval + `pagehide` beacon; `:135` save on tab hide; `:177` flush before submit; `:471` status text.
- `src/app/api/session/[id]/save/route.ts:5-20`.
- `src/lib/session.ts:31-33` `checkFiles()`; `:125-140` `save()`.
- `src/lib/db.ts:190-203` atomic guarded `updateOne` (Mongo); `:224-232` in-memory equivalent.
- `src/lib/submission-rules.ts` shared upload rules.
- Test: `src/lib/session.test.ts:39` ("saves only valid files").
- Commits: `4ce4d5c`, `67f5486`; merged `a3459f1`, PR #38 (`c7a12c4`).

## Revisit when

- Sessions start losing work in practice, or beacon failures show up.
- Files may exceed 100 KB. Then send diffs, or split the beacon from the file payload.
- Integrity events need delivery guarantees. Then accept events separately from file validation.
