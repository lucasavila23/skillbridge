# SkillBridge web app (Phase 1)

```bash
cp .env.example .env.local   # fill in what you have; everything is optional locally
npm install
npm run dev                  # http://localhost:3000, reviewer password in dev: dev-reviewer
npm test                     # 32 tests: upload rules, grading, review and fake-door state rules
npm run build && npm run lint
```

- No `MONGODB_URI`: in-memory store with demo records (`/r/demo-approved`, `/c/demo-cert`, …), reset on restart.
- No `GEMINI_API_KEY`: a labelled demo grader in dev; in production grading shows "unavailable".
- `GET /api/health` reports the database, grader and version.

What is built and what is next: [../../docs/build-log.md](../../docs/build-log.md).
