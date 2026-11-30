# Task group L: live coding session (PR #38)

**Goal:** a timed, HackerRank-style session. It has an in-browser editor and runner, an AI helper that gives hints but never solutions, a camera-on check and paste/tab tracking. The reviewer sees the integrity signals. A video recording was ruled out for legal reasons.

**Files allowed:**
- Lead: `src/lib/session.ts`, `db.ts`, `types.ts`, `store.ts`, `src/app/api/session/[id]/save/`, `actions.ts`, stubs.
- Subagent A: `components/session/Workspace.tsx`, `CameraCheck.tsx`, `pyodide-worker.ts`, `app/challenges/[id]/live/`.
- Subagent B: `lib/helper.ts` and its test, `app/api/session/[id]/hint/`, `components/session/HelperPanel.tsx`.
- Subagent C: `components/IntegrityPanel.tsx`, `SnapshotReplay.tsx`, `lib/integrity.ts` and its test, `app/reviewer/`.

**Limits:**
- The helper never writes solution code. Replies with more than 8 lines in a code block are replaced by a refusal.
- 30 questions per session, 1,000 characters each.
- Autosave uses the same upload rules as D.
- Only the session owner can read or write it.
- No video is stored.
- Subagents touch only their own files.

**Done-check:**
- `session.test.ts`, `helper.test.ts` and `integrity.test.ts` pass.
- End-to-end with real Gemini: start, code, ask for the full solution (refused), submit, and the reviewer sees the timeline.

**Delivered:**
- Lead foundation: `4ce4d5c`.
- A: `67f5486`. B: `71ebe49`. C: `bc57eaa`.
- Lead merges: `b17fda0`, `69c57e7`, `a3459f1`.
- PR #38 merged as `c7a12c4`.
- Live submit reloads on a stale server action after a deploy (`Workspace.tsx` `submit()` `.catch`): fixed 2026-11-30, `final` commit.
