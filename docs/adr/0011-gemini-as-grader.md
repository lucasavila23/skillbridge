# ADR 0011: Gemini as the grader, configured for repeatable, fail-safe calls

- **Status:** Accepted
- **Date:** 2026-11-27 (provider chosen, [`specs/tech-stack.md`](../../specs/tech-stack.md)); 2026-11-29 (assessor built, `4e98f02`); 2026-11-30 (tested model made the default, `5495819`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

The grader needs structured per-criterion output ([ADR 0010](0010-ai-scores-code-decides.md)), must fit a Vercel serverless function, and costs money per call. The team had no budget. The tech-stack record lists "Gemini API, free tier (Google AI Studio)... Free; course-listed tool" as a team decision of 2026-11-27, and "Rejected: ... Claude API as primary (paid; kept as fallback)". Results must be traceable to the prompt and model that produced them, because the ground-truth score is only valid for one prompt/model pair.

## Decision

- **Provider:** Gemini over its REST API (`generateContent`) with plain `fetch`, no SDK.
- **Model:** read from `GEMINI_MODEL`, default `gemini-3.5-flash-lite` (`getGeminiModel()`), the model the team tested locally. The model version Gemini reports (`modelVersion`) is stored on each assessment.
- **Settings:** `temperature: 0`, `responseMimeType: "application/json"` and a `responseSchema` built from the challenge's rubric; 25 s timeout.
- **Traceability:** `PROMPT_VERSION` (now `assessor-v2`) is written on every assessment, shown to the reviewer, exposed by `/api/health`, and recorded in every eval run.
- **Failure is not a fail:** HTTP error, timeout, missing text, bad JSON or invalid scores all give `status: "unavailable"`. The student sees "This is not a fail, and retrying does not use up an attempt." `retryAssessment` re-grades the same stored files only while the status is `unavailable`. It creates no new submission, so the attempt count does not move.
- **Demo grader:** a heuristic `demoCall` (README length + code present), used only when there is no key *and* either `NODE_ENV !== "production"` or `DEMO_GRADER=1`. It records `provider: "demo"`, and the result page shows "Demo grader: ... not an AI assessment." The eval harness never treats a demo run as scored.

## Alternatives considered

- **Claude API as primary.** Rejected by the team on 2026-11-27 because it is paid. It is kept as a fallback and not built (task E3 in the plan).
- **`@google/genai` SDK + Zod**, as the build checklist planned. Rejected during the build, *Rationale (engineering assessment)*: one REST call with a response schema plus `validateScores()` does the same job without two dependencies.
- **Free-text reply parsed with regex.** Rejected: brittle. The schema constrains the shape, and code still validates it.
- **Count an unavailable grading as a fail, or as a used attempt.** Rejected. It would punish students for our outages and break the 2-attempt promise.
- **Fall back to the demo grader in production when Gemini fails.** Rejected. Heuristic scores would be presented as AI grading.

## Consequences

Good:
- No grading cost during the pilot, and no SDK to keep up to date.
- Every assessment says which prompt and model produced it. A model or prompt change is visible and triggers a rerun of the eval ([ADR 0013](0013-ground-truth-evaluation.md)).
- Outages degrade to "retry", never to a wrong result.

Bad / known limits:
- `temperature: 0` does not make Gemini deterministic. This is why the eval repeats each sample 3 times.
- The default is a preview-named model ID, and `GEMINI_MODEL` can change it silently between deploys. The stored `model` and `promptVersion` are the only guard.
- Free-tier rate limits (the eval pauses 4 s between calls) and free-tier data terms: "free-tier inputs may be used by Google, so send only safe test data" ([`specs/tech-stack.md`](../../specs/tech-stack.md)).
- The 25 s timeout has to fit the Vercel function limit. Pages that grade set `maxDuration = 60` (`src/app/challenges/[id]/page.tsx:10`, `src/app/r/[token]/page.tsx:12`, `src/app/session/[id]/page.tsx:9`). The tech-stack record still lists a real grading call on Vercel as untested.
- The helper's demo mode checks `DEMO_GRADER` for any value, while the grader requires `"1"` or non-production. This is a small inconsistency (`helper.ts:82`).

## Implementation

- `src/lib/assessor.ts:4` `PROMPT_VERSION`; `:5` timeout; `:7-9` `getGeminiModel()`; `:55-75` `geminiCall` (`:66` temperature, MIME type, schema; `:74` stored model); `:81-95` `demoCall`; `:97-101` `pickCaller()`; `:104-132` `assess()`.
- `src/app/actions.ts:143-150` `retryAssessment`; `src/app/r/[token]/page.tsx:39-50` retry card, `:59-63` demo label; `src/app/reviewer/[id]/page.tsx:48` provider · model · prompt; `src/app/api/health/route.ts:20-21`.
- `.env.example:6`, `README.md:30` (`GEMINI_MODEL`).
- Commits: `4e98f02`, `6fb06fa` (retry), `5495819` (model default), via `074d144` (PRs #23–#31) and PR #32 (`c8c5994`).

## Revisit when

- Gemini's free tier changes, the model ID is retired, or a scored run misses the thresholds.
- Real student data is graded: move to a paid tier with data-use terms that fit.
- Grading latency approaches the function timeout. Then grade in a background job.
