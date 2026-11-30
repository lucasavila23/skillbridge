# Task group B: walking skeleton

**Goal:** a Next.js app that builds, deploys to Vercel, connects to MongoDB and makes one real Gemini call.

**Files allowed:** `prototype/web/` scaffold (`package.json`, lockfile, `.nvmrc`, configs), `src/lib/db.ts`, `src/app/api/health/`.

**Limits:** Node 22 and exact versions. Add a dependency only with a reason. No secrets in code.

**Done-check:** `npm run build && npm test` pass. The public URL loads while logged out. `/api/health` returns `db: "up"`.

**Delivered:**
- B1 scaffold: `6fb06fa`.
- B3 `db.ts` and `/api/health`: `2218a4a`.
- B2 Vercel deploy: `a700533` and PR #32 (`c8c5994`).
- B4 Gemini timing: tested on a preview deploy (`5495819`, `dd0b552`). Not recorded in the tech-stack ADR log.
