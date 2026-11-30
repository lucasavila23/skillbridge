# ADR 0009: Recover from deployment skew with one guarded reload in the root error boundary

- **Status:** Accepted
- **Date:** 2026-11-30 (`6586c3e`, PR #39; live-submit reload added in the `final` commit)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

A server action is called by an ID compiled into the client bundle. After a new deployment, a page that was loaded from the old one still sends the old IDs. The new server does not recognise them: it answers **409** with the header **`x-nextjs-action-not-found`**, and Next showed a generic "This page couldn't load" (commit message of `6586c3e`).

This is especially likely here:

- Vercel deploys on every merge ([ADR 0002](0002-vercel-hosting.md)), several times a day during the build.
- Students keep pages open for a long time. A live session lasts up to 90 minutes (`session.ts:8`), and a result page waits for a reviewer.
- Every write in the app is a server action ([ADR 0001](0001-nextjs-single-full-stack-app.md)).

## Decision

Add a root error boundary, `src/app/error.tsx` (35 lines):

1. Detect the case with `unstable_isUnrecognizedActionError(error)` from `next/navigation` (`error.tsx:4`, `14`).
2. If it is a stale action, call `location.reload()` once, automatically (`error.tsx:15–22`). The reload fetches the new HTML and bundle, so the next action uses current IDs.
3. **Loop guard:** store the reload time in `sessionStorage` under `sb-reloaded-at`; do not reload again within 30 s (`error.tsx:7`, `18–19`). If storage throws, it still reloads once (`error.tsx:20`).
4. Show a plain explanation and a manual **Reload** button meanwhile: "SkillBridge was just updated … Your saved work is kept" (`error.tsx:26–31`). Any other error shows "Something went wrong" with **Try again** (`reset()`).

The live session's autosave and helper use **route handlers** with stable URLs (`/api/session/[id]/save`, `/hint`), so the student's work keeps saving across a deploy whatever happens to actions.

## Alternatives considered

Rejection reasons below are Rationale (engineering assessment) unless a row says it is a team decision.

| Alternative | Why rejected |
|---|---|
| **Vercel Skew Protection** (routes each client to the deployment it was loaded from) | The fix at the platform level. Per the team's brief it needs a paid Vercel plan, and the project runs on Hobby ([specs/tech-stack.md](../../specs/tech-stack.md)). Not verified against Vercel's current pricing. |
| **`NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`** set to a fixed value | It keeps the key that encrypts action closure variables consistent across builds and instances; it is aimed at self-hosting. Even if it kept some IDs stable, an action that is renamed, removed or changes signature would still fail after a deploy. A handler is needed anyway. Not tested on this project. |
| Poll a version endpoint and prompt "new version available" | More code: a polling timer plus UI. It still misses the click that happens before the next poll. |
| Wrap every action call in client code that catches and reloads | Touches every form; the boundary handles them all in one place. |
| Do nothing; tell users to reload | The default error page gives no hint, and pilot students would read it as a broken product. |

## Consequences

**Good**

- One file, no dependency. Every action that fails into the root boundary self-heals with one reload.
- The guard prevents a reload loop if the error has another cause.

**Bad / known limits**

- **The submitted action is lost.** The reload does not replay it; the user must resubmit. Form inputs that were not saved are cleared.
- **`unstable_` API.** It may be renamed or removed in a Next.js upgrade (pinned at 16.4.6).
- **Not every caller reaches the boundary. Fixed 2026-11-30 for the one known case.** The live workspace calls `submitLiveSession` with its own `.catch`, so a stale-action error there never reached `error.tsx`. Up to `67ebe4d` the student got "Could not submit. Your work is saved; try again", and retrying failed the same way until they reloaded by hand. Now that `.catch` calls `location.reload()` when `unstable_isUnrecognizedActionError(e)` (`src/components/session/Workspace.tsx:178-182`). `submit()` first flushes the work through the autosave route (`:177`), so the reload loses nothing. That path has no loop guard of its own; it only runs on a click or at 0:00.
  - Any new client `.catch` around a server action needs the same check.
- **Root layout errors are not covered.** `error.tsx` does not catch errors thrown in the root layout itself; there is no `global-error.tsx`.
- No automated test: client-only, and it needs two deployments to reproduce ([ADR 0007](0007-typescript-strict-and-vitest.md)).

## Implementation

`src/app/error.tsx:1–35`, added in `6586c3e`, merged in PR #39 (`67ebe4d`), 2026-11-30. Live submit: `src/components/session/Workspace.tsx:5` import, `:178-182` reload in `.catch` (fixed 2026-11-30, `final` commit).

## Revisit when

- The project moves to a paid Vercel plan: turn on Skew Protection and keep `error.tsx` as the fallback.
- Next.js stabilises or renames `unstable_isUnrecognizedActionError`: update the import.
