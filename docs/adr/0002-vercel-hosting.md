# ADR 0002: Host on Vercel with per-commit previews and a visible version label

- **Status:** Accepted
- **Date:** 2026-11-29 (`maxDuration`, version label); first production deployment 2026-11-30 (`a700533`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

Hosting is a **[Team decision]** in [specs/tech-stack.md](../../specs/tech-stack.md): "Local development for everyone, then Vercel … deploy on push, per-commit previews, one-click rollback". The same file fixes the undo procedure as a **[Team decision]**: "promote the previous Vercel deployment, then `git revert`". It also records one untested risk: whether a Gemini grading call finishes inside Vercel Hobby's function time limit. The certification design asked to "check maximum function duration in week 1 with one real assessment call (assessment may take 10–60 s)" ([design](../superpowers/specs/2026-11-12-certification-feature-design.md)).

## Decision

- **Vercel, Git-connected**, root directory `prototype/web`, framework Next.js, Node 22.x (`prototype/web/README.md:23`, `.nvmrc`). Every push gets a preview deployment; testers and teammates use a preview URL before merge (`README.md:23–40`).
- **Rollback = promote the previous deployment** in the Vercel dashboard, then `git revert` the bad commit so `main` matches what is live.
- **`maxDuration = 60`** on the three pages whose server actions grade inline:
  - `src/app/challenges/[id]/page.tsx:10` (`submitSolution`)
  - `src/app/r/[token]/page.tsx:12` (`retryAssessment`)
  - `src/app/session/[id]/page.tsx:9` (`submitLiveSession`)
- The assessor gives up after 25 s and records `unavailable`, never a pass ([specs/security.md](../../specs/security.md) §3), so a slow model ends as a retryable state well inside 60 s.
- **Version label from `VERCEL_GIT_COMMIT_SHA`** (first 7 characters, `"local"` otherwise), shown in the footer (`src/app/layout.tsx:16`, `49`) and returned by `GET /api/health` (`src/app/api/health/route.ts:18`) with `db`, `grader` and `promptVersion`. Anyone can tell which commit served a page or a bug report.
- **Secrets** live only in Vercel environment variables, marked Sensitive, scoped per environment ([specs/security.md](../../specs/security.md) §1).

## Alternatives considered

Rejection reasons below are Rationale (engineering assessment) unless a row says it is a team decision.

| Alternative | Why rejected |
|---|---|
| Netlify, Render or Railway | All workable, but Next.js server actions and route segment config (`maxDuration`) are first-class on Vercel; Vercel is the recorded team decision. |
| A VM or container (e.g. Docker on a cloud VM) | Needs TLS, process management and a deploy pipeline the team would have to build and run. No preview per commit for free. |
| Local run only, recorded demo | Kept only as the fallback in the tech-stack record. Pilot students need a URL. |
| Rollback by `git revert` and redeploy only | Team decision: promote first, then revert. Revert-only is slower (a full build) while the bad version is live. Promotion is instant; the revert follows to keep Git honest. |

## Consequences

**Good**

- Every PR can be tested on a real URL with its own env scope (`README.md:24`).
- The health endpoint is a one-request deploy check: database reachable, which grader runs, which commit (`README.md:38`).
- Rollback does not depend on the build succeeding.

**Bad / known limits**

- Hobby is personal, non-commercial use and restricts private-repo collaboration ([specs/tech-stack.md](../../specs/tech-stack.md), Tools and accounts). A real launch needs a paid plan.
- Deploys cause **version skew** for open tabs; handled in [ADR 0009](0009-deployment-skew-stale-server-actions.md).
- `maxDuration` is set per page, not globally. Three other paths can also trigger grading or a model call and rely on the platform default:
  - `startLiveSession` on `/challenges/[id]/live` grades an expired session through `finish()` (`session.ts:90`).
  - The autosave route grades one through `loadOwned()` (`session.ts:117`).
  - The hint route calls Gemini with a 20 s timeout.
- `/api/health` reports `ok: true` with `db: "memory"` when `MONGODB_URI` is missing (`route.ts:8`, `17`). In production that means nothing is persisted; check the `db` field, not just `ok`.
- Serverless instances do not share memory, so anything held in a module (the in-memory store, rate counters) is per instance. See [ADR 0003](0003-mongodb-atlas-with-memory-fallback.md).

## Implementation

- `maxDuration` first added with grading in `4e98f02` (2026-11-29); live-session page in `4ce4d5c` (2026-11-30).
- Version label: `6fb06fa` (footer) and `2218a4a` (health route), both 2026-11-29.
- First production deploy: `a700533` (2026-11-30), after PR #32.

## Revisit when

- Grading regularly takes more than ~30 s or needs retries: move it to a background job instead of raising `maxDuration`.
- The pilot becomes commercial or a real launch: move off Hobby, and turn on Skew Protection ([ADR 0009](0009-deployment-skew-stale-server-actions.md)).
