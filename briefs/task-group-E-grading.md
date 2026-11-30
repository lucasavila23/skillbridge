# Task group E: AI grading

**Goal:** Gemini scores each rubric criterion and code decides pass or fail. Any AI failure becomes `unavailable`, never pass.

**Files allowed:** `src/lib/rubric.ts`, `src/lib/assessor.ts`, `src/lib/grading.test.ts`, `src/app/r/`, `src/app/how-it-works/`.

**Limits:** the model never decides pass or fail. The prompt marks submissions as untrusted data. 25 s timeout. Bump `PROMPT_VERSION` on any wording change.

**Done-check:** V-B1, V-B2 and V-B3 pass in `npm test`.

**Delivered:**
- E1 and E2: `4e98f02`.
- E4 result page: `6fb06fa`. Feedback is shown after review in PR #37 (`4d09358`).
- E5 accuracy on `/how-it-works`: `64ccc15`.
- Marker escaping in `buildPrompt`, test-first (`assessor.test.ts` failed before, passes after); `PROMPT_VERSION = "assessor-v2"`: fixed 2026-11-30, `final` commit.
- E3 Claude fallback: **not done**.
