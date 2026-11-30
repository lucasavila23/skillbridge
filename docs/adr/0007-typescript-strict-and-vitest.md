# ADR 0007: TypeScript strict mode and Vitest unit tests on pure `lib` functions, test-first for bug fixes

- **Status:** Accepted
- **Date:** 2026-11-29 (first tests with grading, `4e98f02`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

The rules that matter most are domain rules, not UI:

- Code decides pass or fail.
- Invalid AI output never passes.
- At most two attempts per student and challenge.
- A certificate is issued once, and only after a reviewer approves the pass.
- Uploads and autosaves are validated.

The build checklist ties each rule to a validation case (V-A1 … V-C3). Most code is written by coding agents, and [AGENTS.md](../../AGENTS.md) requires them to work **test-first**: "write the failing test, watch it fail, then make it pass", name the V-case in the test, and run `npm test`, `npm run lint` and `npm run build` before claiming done. The tech-stack record notes that "TypeScript does not replace validating incoming data" **[Team decision 2026-11-12]** ([specs/tech-stack.md](../../specs/tech-stack.md)).

## Decision

- **TypeScript with `"strict": true`** (`tsconfig.json:7`), checked by `next build`. Shared types live in `src/lib/types.ts`. Runtime validation still happens at every trust boundary (`submission-rules.ts`, `session.ts`, `rubric.ts` `validateScores`).
- **Vitest 3.2.4**, `npm test` = `vitest run` (`package.json:10`). Tests sit next to the code as `src/lib/*.test.ts`. Sample student code in `ground-truth/` and `examples/` is excluded (`vitest.config.ts:3–4`).
- **Test pure `lib` functions, not pages.** Rules are written as functions with no framework dependency (e.g. `decide`, `validateScores`, `checkSubmission`, `progress`, `cleanProfile`, `encode`/`decode`, `buildPrompt`, `tooMuchCode`), so a test needs no server, browser or network.
- **Store tests use the in-memory store.** Tests run without `MONGODB_URI`, so `collection()` returns the `Map` stand-in ([ADR 0003](0003-mongodb-atlas-with-memory-fallback.md)). Tests can never write to Atlas.
- **Bug fixes start with a failing test.** Example: the grading-prompt delimiter injection. `assessor.test.ts` was written first and failed; then `buildPrompt` was changed to neutralise `<<<`/`>>>` ([specs/security.md](../../specs/security.md) §6.3).

Current suite (run on 2026-11-30 on `final-evidence`, the tree committed as `final`): **11 files, 76 tests, all passing**, in about 1 s.

| File | Covers |
|---|---|
| `grading.test.ts` (23) | V-B1 code decides, V-B2 invalid AI output rejected, V-B3 errors never pass, V-A2 upload rules |
| `store.test.ts` (9) | V-A1/V-A3 attempts, V-C3 review guards, V-C1/V-C2 certify once |
| `eval-score.test.ts` (7), `challenges.test.ts` (7) | V-B4 scored-run thresholds; challenge files are well-formed |
| `helper.test.ts` (8), `assessor.test.ts` (1) | Prompt building, code-length cap, question limits, delimiter injection |
| `passwords.test.ts` (5), `student-auth.test.ts` (4) | Hashing, salt, dummy hash, one account per email; cookie tamper, no secret, `next` paths |
| `profile.test.ts` (6), `session.test.ts` (3), `integrity.test.ts` (3) | Progress states and link cleaning; session rules; integrity summary |

## Alternatives considered

Rejection reasons below are Rationale (engineering assessment) unless a row says it is a team decision.

| Alternative | Why rejected |
|---|---|
| Jest | Needs extra TypeScript/ESM transform config. Vitest runs TS directly and is faster to start. |
| End-to-end tests (Playwright) as the main suite | Slow, and needs a running app and seeded data. The rules are reachable as pure functions. Browser checks were done by hand or with an agent (`webapp-testing`) and are recorded per route in [docs/endpoints.md](../endpoints.md). |
| Component tests (React Testing Library) | The UI holds little logic; cost not justified for a pilot. |
| Plain JavaScript or non-strict TS | Loses null-safety on optional fields such as `review?`, `certificate?` and `assessment.decision`, which the state machine depends on. |

## Consequences

**Good**

- The rules most likely to cause harm (a false pass, a double certificate) are pinned by fast tests named after their V-case.
- Agents get immediate, objective feedback; "done" means the suite passes, not that the code was written.

**Bad / known limits: not covered by automated tests**

- **Server actions and route handlers**: auth checks, redirects, cookie flags and the 401/404/409 responses. These were checked in the browser and with curl, per `docs/endpoints.md`.
- **Real MongoDB behaviour**: indexes, `$slice`, duplicate-key mapping. The in-memory stand-in is not the driver ([ADR 0003](0003-mongodb-atlas-with-memory-fallback.md)).
- **Real Gemini calls**: covered by the ground-truth eval (`npm run eval`), not by unit tests.
- **Client components**: the live workspace, Pyodide runs, camera check, autosave timer, and the stale-deploy reloads in `error.tsx` and in the live submit ([ADR 0009](0009-deployment-skew-stale-server-actions.md)).
- **The upload attempt guard** in `submitSolution` (an open live session counts as an attempt, fixed 2026-11-30) has no unit test; the store-level limit it sits in front of does (`store.test.ts`).
- **Accessibility and visual regressions.**
- **CI is new; its first run passed on PR #40 (2026-11-30, 43 s).** `.github/workflows/ci.yml` (added 2026-11-30) runs `tsc --noEmit`, ESLint, Vitest and `next build` on every push to `main` and every PR, without `MONGODB_URI` or `GEMINI_API_KEY`. Its first run will be the next push. Before it, the suite ran only when a person or agent ran it before merging.

## Implementation

`tsconfig.json:7`, `vitest.config.ts:1–4`, `package.json:10`, `src/lib/*.test.ts`. First tests in `4e98f02` (2026-11-29); each feature PR (#35, #36, #38) added its own; `assessor.test.ts` added test-first on 2026-11-30 (fixed 2026-11-30, in the `final` commit). CI: `.github/workflows/ci.yml` (repo root).

## Revisit when

- CI fails on `main`, or becomes slow enough that people skip it: fix it before merging more features.
- A route-level bug escapes: add a small Playwright smoke test (sign in → submit → result) against a preview deployment.
