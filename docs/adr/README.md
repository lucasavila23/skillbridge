# Architecture Decision Records

One file per significant technical decision: context, options considered, the decision, consequences and the code that implements it (Michael Nygard format). Overview: [architecture.md](../architecture.md). Security record: [specs/security.md](../../specs/security.md).

| # | Decision | Status |
|---|---|---|
| 0001 | [One Next.js App Router app for pages, writes and APIs](0001-nextjs-single-full-stack-app.md) | Accepted |
| 0002 | [Host on Vercel with per-commit previews and a visible version label](0002-vercel-hosting.md) | Accepted |
| 0003 | [MongoDB Atlas through one cached client, with an in-memory fallback and atomic guarded updates](0003-mongodb-atlas-with-memory-fallback.md) | Accepted |
| 0004 | [Student accounts with scrypt passwords and an HMAC-signed stateless cookie](0004-student-accounts-scrypt-and-signed-cookie.md) | Accepted |
| 0005 | [Reviewer access through one shared password and a separate strict cookie](0005-reviewer-shared-password.md) | Accepted |
| 0006 | [Unguessable capability URLs for results and certificates; opt-in public profile with a stable ID](0006-capability-urls-and-public-profile.md) | Accepted |
| 0007 | [TypeScript strict mode and Vitest unit tests on pure `lib` functions, test-first for bug fixes](0007-typescript-strict-and-vitest.md) | Accepted |
| 0008 | [Tailwind v4 with a single emerald accent, and accessibility basics in shared components](0008-tailwind-single-accent-and-accessibility-basics.md) | Accepted |
| 0009 | [Recover from deployment skew with one guarded reload in the root error boundary](0009-deployment-skew-stale-server-actions.md) | Accepted |
| 0010 | [The AI scores, code decides, a person approves](0010-ai-scores-code-decides.md) | Accepted |
| 0011 | [Gemini as the grader, configured for repeatable, fail-safe calls](0011-gemini-as-grader.md) | Accepted |
| 0012 | [Prompt-injection defence: student text is delimited, neutralised data](0012-prompt-injection-defence.md) | Accepted |
| 0013 | [Ground-truth evaluation harness with human labels and fixed thresholds](0013-ground-truth-evaluation.md) | Accepted |
| 0014 | [The live session is a server-owned timed sitting](0014-live-session-server-owned-timer.md) | Accepted |
| 0015 | [Run student Python in the browser with Pyodide in a Blob Web Worker](0015-pyodide-in-browser-python.md) | Accepted |
| 0016 | [CodeMirror 6 (`@uiw/react-codemirror`) as the session editor, not Monaco](0016-codemirror-over-monaco.md) | Accepted |
| 0017 | [An integrity log instead of video recording](0017-integrity-log-not-video.md) | Accepted |
| 0018 | [An AI helper that gives hints, never the solution](0018-ai-helper-hints-not-solutions.md) | Accepted |
| 0019 | [Autosave every 10 s plus a beacon on page hide, guarded on the server](0019-autosave-design.md) | Accepted |
