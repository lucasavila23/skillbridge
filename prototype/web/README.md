# SkillBridge web app (Phase 1)

```bash
npm install
npm run dev        # http://localhost:3000, reviewer password in dev: dev-reviewer
npm run build && npm run lint
```

Env vars (production): `REVIEWER_PASSWORD`, `SESSION_SECRET`; optional `SEED_DEMO=1` for demo records.
Coming with the backend: `MONGODB_URI`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `ANTHROPIC_API_KEY`.

What is built and what is next: [../../docs/build-log.md](../../docs/build-log.md).
