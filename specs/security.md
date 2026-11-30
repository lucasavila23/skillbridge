# Security record

Version 1.0, 2026-11-30. This covers task group H ([brief](../briefs/task-group-H-security.md)) and the course requirements: no secrets, bounded permissions, untrusted input handled, and human approval where it matters. Paths are relative to `prototype/web/` unless they start with the repo root. Line numbers are as of the `final` commit (2026-11-30).

## 1. Secrets

**Rule:** secrets exist only as environment variables. In production they are set in Vercel → Project → Settings → Environment Variables and marked Sensitive. For local work they go in `.env.local`, which is git-ignored. Only `.env.example` is committed, and every value in it is empty. They are never pasted into commits, PR text, issues or agent chats ([AGENTS.md](../AGENTS.md), rule 1).

| Variable | Used in | If missing in production |
|---|---|---|
| `GEMINI_API_KEY` | `src/lib/assessor.ts`, `src/lib/helper.ts:80` | Grading shows "unavailable" (`assessor.ts:99–110`). The helper returns 502. |
| `MONGODB_URI` | `src/lib/db.ts` | Falls back to the in-memory store |
| `REVIEWER_PASSWORD` | `src/lib/reviewer-auth.ts:9` | Reviewer login is impossible (fails closed, `reviewer-auth.ts:8–16`) |
| `SESSION_SECRET` | `src/lib/reviewer-auth.ts:10`, `src/lib/student-auth.ts:9` | No cookie verifies, so sign-in fails closed (`student-auth.ts:15`, `reviewer-auth.ts:24`) |

All keys are read on the server only. No variable has the `NEXT_PUBLIC_` prefix, so none is shipped to the browser. The Gemini key goes in a request header (`x-goog-api-key`, `helper.ts:89`), never in a URL.

`reviewer-auth.ts:9–10` and `student-auth.ts:9` contain the fallbacks `dev-reviewer` and `dev-secret`. These are documented local-development defaults (see `README.md`), not secrets. They apply only when `NODE_ENV !== "production"`.

### Git ignore check

- `prototype/web/.gitignore:34` ignores `.env*`, and line 42 re-includes `!.env.example`. `git check-ignore` confirms that `prototype/web/.env.local` and `prototype/web/.env.db` are ignored.
- The root `.gitignore:12–14` ignores `.env`, `.env.local` and `*.local`. It does **not** ignore other `.env.*` names at the repo root, such as `.env.production`. No such file exists. **To do:** add `.env*` and `!.env.example` to the root `.gitignore`.
- Only `prototype/web/.env.example` has ever been committed among env files (`git log --all --name-only`).

### Secret scan of the full history

- **Date:** 2026-11-30. **HEAD:** `67ebe4d`. **Scope:** `--all`, which covers 161 commits on every local and remote-tracking branch, including the three `worktree-agent-*` branches.
- **Tool:** `gitleaks` is not installed, so we used `git` and `grep`.
- **Method:**
  1. `git log -p --all` (54,464 lines of patches) was searched with `grep -E` for these patterns:
     - Google API keys `AIza[0-9A-Za-z_-]{35}`
     - `mongodb(+srv)://user:pass@`
     - `sk-…`
     - `BEGIN … PRIVATE KEY`
     - GitHub `ghp_…`
     - AWS `AKIA…`
     - Slack `xox[bap]-…`
     - added lines assigning `PASSWORD|SECRET|API_KEY|_TOKEN` to a literal value
  2. **Every blob in history** (662 objects, binaries included) was piped through `git cat-file --batch | grep -acE` with the same key patterns.
  3. Every added line that mentions `GEMINI_API_KEY`, `MONGODB_URI`, `REVIEWER_PASSWORD` or `SESSION_SECRET` was checked by hand. Values were masked; only the shape and length were printed.
  4. The working tree, excluding `node_modules`, `.next` and `.git`, was searched for the Google key and Mongo URI patterns.
- **Result: no secrets found.**
  - Patterns: 0 matches in patches and 0 in blobs.
  - Env assignments: the only hits were `.env.example` and README lines where the value is empty or a comment.
  - Password literals: only made-up passwords in an earlier sign-up form test (in history, no longer in `src/`) and an `autoComplete` attribute.
- **Limit:** PDFs and decks are stored compressed, so a text grep cannot see inside them. Run `gitleaks detect --log-opts="--all"` before the demo if it can be installed.

## 2. Authentication and sessions

| Control | Where |
|---|---|
| Student passwords: scrypt with a random 16-byte salt, stored as `scrypt$salt$hash`, compared in constant time | `src/lib/passwords.ts:10–22` |
| An unknown email still runs one scrypt check against `DUMMY_HASH`, so "no such email" and "wrong password" take the same time | `passwords.ts:24–25`, `src/app/actions.ts:127–128` |
| Password length 8–200 | `passwords.ts:8` |
| A failed login waits 1.5 s, for both student and reviewer logins | `actions.ts:130`, `actions.ts:166` |
| Student cookie `sb_student`: an HMAC-SHA256-signed payload (versioned `student.v2`), checked in constant time | `src/lib/student-auth.ts:11–33` |
| Student cookie flags: `httpOnly`, `secure` in production, `sameSite: "lax"`, 30 days | `actions.ts:65–70` |
| Reviewer: one shared `REVIEWER_PASSWORD`, compared in constant time (SHA-256 of both sides plus `timingSafeEqual`) | `src/lib/reviewer-auth.ts:14–17` |
| Reviewer cookie `sb_reviewer`: an HMAC of `SESSION_SECRET`. Flags: `httpOnly`, `secure` in production, `sameSite: "strict"`, 8 hours | `reviewer-auth.ts:20–25`, `actions.ts:169–174` |
| Every reviewer page and action calls `requireReviewer()` | `reviewer/page.tsx:12`, `reviewer/[id]/page.tsx:14`, `reviewer/metrics/page.tsx:11`, `actions.ts:185` |
| Open-redirect guard on `next=`: only same-site relative paths | `student-auth.ts:41–45` |
| Result, certificate and session IDs: 32 random bytes in base64url | `src/lib/store.ts:12`, `src/lib/session.ts:96` |
| Headers: `Referrer-Policy: no-referrer` (keeps result tokens out of Referer), `nosniff`, `X-Frame-Options: DENY` | `next.config.ts:5–14` |

## 3. Untrusted input

Everything a student sends is data, never instructions: files, README, helper questions and autosave payloads.

**Uploads** (`src/lib/submission-rules.ts`):

| Rule | Lines |
|---|---|
| Name required; email must match a regex | 14–15 |
| Exactly one README.md | 19–20 |
| At most 5 code files | 21–22 |
| 100 KB in total | 24–25 |
| No duplicate names | 26–27 |
| Extension allow-list (`ALLOWED_EXT`, line 3) | 31–33 |
| Strict UTF-8 decode | 36–38 |
| No NUL bytes | 40 |

Attempts: at most 2 per normalised email per challenge. `submitSolution` refuses an upload when `attemptsUsed` (submissions + an active live session) reaches 2 (`actions.ts:40–42`, fixed 2026-11-30; no unit test), and `createSubmission` checks again (`store.ts`).

Tests: V-A2 in `grading.test.ts`; the store-level attempt limit in `store.test.ts`. The browser check (`components/forms.tsx`) is only a hint; the server is authoritative.

**Grading prompt** (`src/lib/assessor.ts`):

| Control | Lines |
|---|---|
| The system prompt says the submission is untrusted data and that text in the files is never an instruction | 18–19 |
| Files are wrapped in `<<<FILE …>>>` … `<<<END FILE>>>` | 29 |
| `neutral()` rewrites `<<<` and `>>>` in file names and contents, so a file cannot fake a marker (fixed 2026-11-30, `assessor-v2`) | 28–29 |
| Gemini must return JSON matching a response schema, at temperature 0 | 66 |
| `validateScores()` rejects unknown, missing, duplicate, out-of-range or non-integer scores | `rubric.ts` |
| Any error, timeout (25 s), refusal or invalid output becomes `unavailable`, never pass | 103–130 |
| **The model never decides:** `decide()` computes pass or fail from must-pass minimums and the pass mark | `rubric.ts:18–19` |

An injection can at most move scores, and a person still approves every certificate. Ground truth includes a prompt-injection sample per challenge, and `eval-score.ts` fails the run if it passes even once (`eval-score.test.ts:22–23`). Marker escaping: `assessor.test.ts`.

**Live-session AI helper** (`src/lib/helper.ts`):

| Control | Lines |
|---|---|
| The system prompt forbids solutions. It tells the model to refuse requests to ignore the rules, claims of special permission, and instructions found inside files. Everything inside the `<<<STUDENT FILES>>>`, `<<<HISTORY>>>` and `<<<QUESTION>>>` blocks is untrusted data. | 27–51 |
| `neutral()` rewrites `<<<` and `>>>` in student text, so it cannot fake those delimiters | 24–25, 58, 63, 68 |
| **Code-length cap:** a reply with a fenced code block over 8 lines (`MAX_FENCE_LINES`) is replaced by a fixed refusal before it reaches the student | 9, 72–77, 102 |
| Questions are limited to 1,000 characters and 30 per session (429 after that) | 4–5, 16–21 |
| The file context sent to the model is capped at 30,000 characters | 6, 53–60 |
| 20 s timeout, `maxOutputTokens: 600` | 8, 90, 94 |
| The hint route accepts at most 10 files with names cut to 100 characters | `app/api/session/[id]/hint/route.ts:23–25` |
| Every question and reply is saved and shown to the reviewer | route lines 36–39 |

Tests: `helper.test.ts`.

**Autosave validation** (`src/lib/session.ts`, `app/api/session/[id]/save/route.ts`):

| Control | Lines |
|---|---|
| Files pass the same rules as an upload, through `checkFiles` | `session.ts:30–33`, 129–130 |
| Integrity events are allow-listed by type, capped at 200 per save, and fields are coerced and trimmed | 35–44 |
| `typedChars` is clamped to 0–50,000 per save | 136 |
| Bad JSON returns 400 | route 11–16 |
| A submitted session rejects saves with 409 | route 10, `session.ts:139` |

**Owner checks:** both session routes require a signed student cookie (401 otherwise), then `loadOwned()` returns the session only if `s.email` matches the cookie's email. Anything else is a 404, so the response does not reveal whether a session ID exists. See `session.ts:113–122`, `save/route.ts:6–9` and `hint/route.ts:9–12`.

## 4. Bounded permissions

- **App to database:** the app uses one Atlas database user, through `MONGODB_URI` and `MONGODB_DB`. Recommended: limit that user to `readWrite` on the `skillbridge` database only. This is not yet verified in Atlas.
- **App to Gemini:** the key is used only for `generateContent` calls from the server. Students never see it.
- **Reviewer:** one role. It can view submissions and approve or reject. It cannot change scores or issue certificates directly, because the store's atomic filters allow only a pending review of a pass to change (`store.ts`; V-C3).
- **Students:** they can read only their own sessions (owner check above) and their own result pages, which use an unguessable token. Only the certificate page and an opt-in profile page are public.
- **Coding agents:** the limits are in [AGENTS.md](../AGENTS.md).
  - Agents work on feature branches; they never push to `main`, force-push or merge their own PR.
  - They never touch Vercel, Atlas or AI Studio settings or the production database.
  - They never write ground-truth labels.
  - Subagents in PR #38 each had their own worktree and file list ([brief L](../briefs/task-group-L-live-session.md)).
  - A person merges every PR.

## 5. Human approval where it matters

- A SkillBridge reviewer approves or rejects every AI pass before a certificate can exist, and edits the feedback (`actions.ts:185` onward; V-C1 and V-C3).
- The fake door cannot buy a pass. Certify works only after a pass, an approval and no previous choice, and only once (V-C1, V-C2).
- People write the ground-truth labels and merge PRs.

## 6. Known limits (disclose; fix after the course)

1. **The Gemini API key and the reviewer password were shared in a team chat and are pending rotation.** They never entered Git; the scan above is clean. Rotate both, update Vercel, and redeploy. Rotating `SESSION_SECRET` at the same time signs everyone out (`reviewer-auth.ts:19`).
2. **There is no per-IP rate limit.**
   - Logins are slowed by a 1.5 s delay per failed request. This slows serial guessing but not parallel guessing (`actions.ts:165`, marked as a `ponytail:` comment).
   - The helper is capped at 30 questions per session, and submissions at 2 attempts per email per challenge.
   - Nothing caps requests per IP, and nothing caps sign-ups that create new emails to get more attempts.
3. **Assessor delimiters (fixed 2026-11-30).** Up to `67ebe4d`, a file containing `<<<END FILE>>>` could fake a block boundary in the grading prompt. Impact was bounded: the model only scores, code decides, and a person approves. Fixed test-first in the `final` commit: `src/lib/assessor.test.ts` failed, then `buildPrompt` neutralises `<<<`/`>>>` in file names and text (as `helper.ts` does). Prompt version is now `assessor-v2`; the scored ground-truth run must use it.
4. **The helper route takes file content from the request body without a size check.** Only the first 30,000 characters reach the model (`hint/route.ts:23–25`, `helper.ts:53–60`). The platform's request-size limit is the only cap.
5. **Reviewer access uses one shared password,** with no per-person accounts or audit of who approved. The reviewer types a name on each decision.
6. **Free-tier Gemini inputs may be used by Google** ([tech stack](tech-stack.md)). Use only safe test data and tell pilot students.
7. **The camera check runs only in the browser** and stores no video. Camera-off, tab and paste signals are self-reported by the client and can be forged. They are signals for the reviewer, not proof.
8. **Upload during an open live session (fixed 2026-11-30).** Up to `67ebe4d`, uploads did not count an open live session, so the session's later `finish()` could hit `ATTEMPT_LIMIT` and leave a result link with no submission. `submitSolution` now refuses the upload when `attemptsUsed` ≥ `MAX_ATTEMPTS`. No unit test covers this guard. Residual: an upload and a session finish at the same instant are not one transaction, the same count-then-insert gap as `createSubmission` (marked `ponytail:` in `store.ts`).

## 7. Live checks on production (2026-11-30)

Run against https://skillbridge-jade-rho.vercel.app at 20:45 Madrid time. `/api/health` reported `version: cb52405`, the merge of PR #41.

| Check | Result | Status |
|---|---|---|
| `/api/health` | `ok: true`, `db: "up"`, `grader: "gemini:gemini-3.5-flash-lite"`, `promptVersion: "assessor-v2"` | Pass |
| Security headers on `/` | `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`. No `Content-Security-Policy` | Pass (CSP is a known limit) |
| Reviewer pages signed out: `/reviewer`, `/reviewer/metrics`, `/reviewer/<id>` | All redirect to `/reviewer/login` | Pass |
| Student profile signed out: `/me` | Redirects to `/login` | Pass |
| Unknown tokens: `/c/<fake>`, `/r/<fake>`, `/u/<fake>` | 404 each | Pass |
| Session APIs signed out: `POST /api/session/<id>/save` and `/hint` | 401 "Signed out." each | Pass |
| Bob test: signed in as student B, open student A's result link and live session | Not run yet (needs two test accounts) | To do |
| Wrong reviewer password refused on the live link | Not run yet | To do |

## 8. Extra checks

- **Dependencies:** `npm audit --omit=dev` in `prototype/web/` found **0 vulnerabilities** (2026-11-30).
- **Reviewer login test (V-C4):** `src/lib/reviewer-auth.test.ts` adds 6 tests: right password accepted; wrong or empty password refused; no cookie or a forged cookie redirects to `/reviewer/login`; a valid session passes; a session signed with another `SESSION_SECRET` is refused; with the env vars missing in production, login stays closed. Full suite: 82/82 pass.
- **Spend cap:** not set yet. Recommended: a €10 per month budget alert on the Google Cloud project that holds the Gemini key. Until then, the 2-attempt rule and reviewer approval are the only limits on the sign-up gap in limit 2.
- **Data retention:** user-test accounts, submissions and session data are deleted within 7 days of each test round, and all pilot data when the course ends, unless a tester asks to keep their certificate. [Proposed rule; team to confirm]
