# Live coding session: plan

Version 1.0, 2026-11-30. Built on 2026-11-30 as PR #38. Agent split is described in [`AGENTS.md`](../../AGENTS.md): a lead wrote the shared contract first, then three subagents built in separate worktrees with no overlapping files, then the lead merged and reviewed.

## Build steps

| # | Step | Delivered by |
|---|---|---|
| 1 | Foundation: `LiveSession` types, sessions store, `startOrResume`, `save`, `finish`, `summarize`, `cleanEvents`, autosave route, start and submit actions, stub components; `session.test.ts` | `4ce4d5c` (lead) |
| 2 | AI helper: `helper.ts` prompt with anti-solution rules and delimited untrusted data, `tooMuchCode` guard, question limits, hint route, chat panel; `helper.test.ts` | `71ebe49` (subagent B), merged `b17fda0` |
| 3 | Reviewer integrity view: `integrity.ts` thresholds and timeline spans, `IntegrityPanel`, `SnapshotReplay`, queue summary line, "How it works" text; `integrity.test.ts` | `bc57eaa` (subagent C), merged `69c57e7` |
| 4 | Workspace: CodeMirror multi-file editor, Pyodide worker, camera check, paste/tab/camera capture, autosave client, auto-submit, live start page | `67f5486` (subagent A), merged `a3459f1` |
| 5 | PR merged to `main` | PR #38 `c7a12c4` |
| 6 | Pages from an older deploy reload when a server action changed (hit on production during the live flow) | PR #39 `6586c3e`, merged `67ebe4d` |
| 7 | Live submit also reloads on a stale action (its own `.catch` never reached `error.tsx`); uploads count an open session as an attempt | fixed 2026-11-30, `final` commit |

## Still to do

- Check and update the three live-session rows still marked ⬜ in [endpoints.md](../../docs/endpoints.md) (`/challenges/[id]/live`, `/session/[id]`, hint route) on the deployed build.
- Add a recorded, repeated helper run against real Gemini with injection and "give me the solution" prompts (V9 in [validation.md](validation.md)).

## Review

Each step is a commit; merges `b17fda0`, `69c57e7`, `a3459f1` and PR #38 are the reviewed integration points. Test results are in [validation.md](validation.md).
