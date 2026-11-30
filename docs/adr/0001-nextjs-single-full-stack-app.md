# ADR 0001: One Next.js App Router app for pages, writes and APIs

- **Status:** Accepted
- **Date:** 2026-11-12 (team decision); implemented 2026-11-29 (`6fb06fa`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

Phase 1 must ship a submit → AI grade → human review → certificate flow within the course timeline, built by a small team whose members share the work through coding agents. The tech-stack record already fixes Next.js + TypeScript as a **[Team decision 2026-11-12]**: "One repo and one language for frontend and backend, shared types; the team knows it; native to Vercel" ([specs/tech-stack.md](../../specs/tech-stack.md)). The certification design keeps it for the same reason ([design, Tech stack](../superpowers/specs/2026-11-12-certification-feature-design.md)). What remained open was *how* the backend is shaped inside Next.js.

## Decision

One Next.js 16 App Router application (`next` 16.4.6, React 19.3) is the whole system:

- **Pages** are server components that read the store directly (e.g. `src/app/r/[token]/page.tsx`, `src/app/reviewer/page.tsx`).
- **Writes from forms** are server actions in one file, `src/app/actions.ts` (`"use server"`, line 1): `submitSolution` (27–52), the student and reviewer auth actions (72–138, 160–179), `chooseCertification` (149–158), `reviewerDecision` (181–199) and the live-session actions (202–235).
- **Non-form or machine traffic** goes through route handlers: `GET /api/health` (`src/app/api/health/route.ts`), and the live session's `POST /api/session/[id]/save` and `/hint`, which the editor calls with `fetch` on a timer or per question.
- **Domain logic** lives in plain modules under `src/lib/` (store, rubric, assessor, session, auth). Actions and routes are thin: parse input, check auth, call `lib`, redirect.

Every server action is treated as a public `POST` endpoint: it validates its own input and checks its own auth. [docs/endpoints.md](../endpoints.md) lists each one with its rules.

## Alternatives considered

Rejection reasons below are Rationale (engineering assessment) unless a row says it is a team decision.

| Alternative | Why rejected |
|---|---|
| Separate API server (e.g. Express/Fastify) + Next.js or SPA frontend | Two deployables, two sets of env vars, CORS and a typed client to keep in sync. Nothing in Phase 1 needs an API consumed by a third party. |
| SPA (Vite/React) + backend-as-a-service | Moves auth and the "code decides pass/fail" rule toward the client or into vendor rules; the grading call and secrets must stay server-side ([specs/security.md](../../specs/security.md) §1). |
| Next.js with route handlers only (REST everywhere) | Each form would need a hand-written `fetch`, JSON parsing and error mapping. Server actions give progressive-enhancement forms and `useActionState` error display (`src/components/forms.tsx`) for less code. Route handlers are kept where a stable URL matters (autosave, hint, health). |
| Pages Router | Older model; no server actions or server components. No reason to start new code on it. |

## Consequences

**Good**

- One language and one set of types (`src/lib/types.ts`) from database record to page.
- One deploy unit on Vercel ([ADR 0002](0002-vercel-hosting.md)); secrets never leave the server because no variable uses `NEXT_PUBLIC_`.
- Domain rules sit in pure `lib` functions that Vitest can test without a server ([ADR 0007](0007-typescript-strict-and-vitest.md)).

**Bad / known limits**

- Server actions are endpoints that do not look like endpoints. A missing auth check is easy to overlook in review; mitigated by the checklist in `docs/endpoints.md` and by `requireReviewer()` at the top of every reviewer action (`actions.ts:185`).
- Action IDs are build-specific, so pages left open across a deploy break on their next action. See [ADR 0009](0009-deployment-skew-stale-server-actions.md).
- Grading runs synchronously inside the request (`actions.ts:48`, `session.ts:158`), so the request duration is bounded by the platform limit ([ADR 0002](0002-vercel-hosting.md)). No queue or background worker.
- The app is coupled to Next.js and Vercel conventions; a move off Next would rewrite the action layer (the `lib` layer would survive).

## Implementation

- Frontend skeleton: `6fb06fa` (2026-11-29). Grading and store wiring: `4e98f02`, `2218a4a`. Landed on `main` through PR #32 (`c8c5994`, 2026-11-30).
- `src/app/actions.ts` (all writes), `src/app/api/**/route.ts` (three route handlers), `src/lib/*` (domain).
- `next.config.ts:4–17`: one place for cross-cutting headers.

## Revisit when

- A second client (mobile app, company integration) needs a stable, versioned API: add route handlers or a separate API over the same `lib` functions.
- Grading must outlive a request (longer models, retries, batches): move it to a queue.
