# Task group D: submit a solution

**Goal:** a student uploads code and a README and gets a private result link.

**Files allowed:** `src/lib/submission-rules.ts`, `src/lib/store.ts` (token and attempt functions), `src/app/actions.ts` (submit), `src/app/challenges/`, `src/app/page.tsx`, `src/components/forms.tsx`, and their tests.

**Limits:** at most 5 files plus exactly one README.md, 100 KB in total, allowed extensions only, UTF-8 text only. At most 2 attempts per normalised email per challenge. The server is authoritative.

**Done-check:** V-A1 (a valid upload is stored and returns a token), V-A2 (one test per rejection reason) and V-A3 (a third attempt is refused) pass in `npm test`.

**Delivered:**
- `6fb06fa` (rules, store, form) and `2218a4a` (`store.test.ts`).
- The browser upload check and keeping form input after errors: `5ee78c4`.
- All of the above integrated in PR #32.
- The submit route is a server action, not `POST /api/submissions`.
- Uploads refused while an open live session holds the last attempt (`attemptsUsed` in `submitSolution`): fixed 2026-11-30, `final` commit. No unit test covers it; a same-instant upload and session finish is still not transactional.
