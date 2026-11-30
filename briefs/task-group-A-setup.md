# Task group A: setup and course paperwork

**Goal:** accounts and keys exist, the spec folders exist, and the root agent rules are written.

**Files allowed:** `prototype/web/.env.example`, `specs/2026-11-*/`, `AGENTS.md`, `briefs/`, `evidence-log/`.

**Limits:** keys go only into Vercel env vars and local `.env.local`, never into Git or chat. No real personal data.

**Done-check:** `/api/health` on Vercel reports the database and the grader. The secret scan of the full history finds nothing (see [specs/security.md](../specs/security.md)). A fresh agent can read `AGENTS.md` and run `npm test` without asking.

**Delivered:**
- A1 accounts and keys: the Gemini model was tested and configured in `5495819` and `dd0b552`. The first Vercel deploy was `a700533`, and MongoDB Atlas was used from PR #32 (`c8c5994`).
- A2 spec folders: the folders under `specs/2026-11-29-*` and `specs/2026-11-30-live-coding-session` were written on 2026-11-30 and go into the `final` commit.
- A3 root `AGENTS.md`: written on 2026-11-30, in the `final` commit.
- A4 old evidence wording: not done. No commit found.
