# SkillBridge Phase 1: endpoint checklist

**Updated 2026-11-30, branch `feat-live-session`.** Every route the pilot needs, with its auth, inputs, rules and how it was checked.

Phase 1 uses Next.js **server actions** for writes instead of a separate REST API. A server action is still an HTTP endpoint: a `POST` to the page, carrying a `Next-Action` header. Each one has to validate its own input and check its own auth, exactly like an API route. That's why actions are listed here too.

Legend: ✅ built and checked · ⚠️ built, with a gap noted · ⬜ needed, not built · ➖ Phase 2, deliberately not built

## 1. Pages (GET)

| Status | Route | Who | What it shows | Rules | Checked by |
|---|---|---|---|---|---|
| ✅ | `/` | anyone | Landing page: why certify, how it works, research figures with sources, challenges modelled on real teams, example certificate | No partner or SkillBridge results claimed | browser |
| ✅ | `/challenges` | anyone | The two example challenges, price shown up front | Each one labelled "example, not supplied by a company" | browser |
| ✅ | `/login` | anyone | Sign in with email and password; link to sign-up | `next` limited to relative paths (no open redirect); `noindex` | unit tests, browser |
| ✅ | `/signup` | anyone | Create an account: name, email, password | Same `next` rule; `noindex` | browser |
| ✅ | `/me` | signed-in student | Profile: header (name, headline, links), stats, progress per challenge (best score vs pass mark, attempts, next step), certificates, submission history | Redirects to `/login` when signed out; `noindex` | unit tests, browser |
| ✅ | `/me/edit` | signed-in student | Edit name, headline, location, GitHub, LinkedIn, website; public on/off | Same redirect; `noindex` | browser |
| ✅ | `/u/[id]` | anyone with the link | Public profile: name, headline, links, issued certificates only | 404 unless the owner made it public; never shows email, failed attempts or files; 12-char random id; `noindex` | browser |
| ✅ | `/r/[token]/checkout` | holder of the result link | Placeholder checkout: order summary, disabled card fields, "no charge" notice | Redirects to the result unless the pass is approved and no choice was made yet | browser |
| ✅ | `/challenges/[id]` | anyone (submit: signed-in student) | Brief, rubric and price up front; the submit form once signed in | Unknown id → 404 | browser |
| ✅ | `/r/[token]` | holder of the private link | Status: grading / unavailable + retry / fail / pass awaiting review / approved + fake door / rejected + reason / certified + link | 43-char random token; `noindex`; unknown → 404; demo-grader banner | browser, e2e |
| ✅ | `/c/[token]` | anyone with the link | Name, challenge, date, rubric scores, reviewer feedback and name, method, grader accuracy | Separate token from the result token; only exists after certifying | browser, e2e |
| ✅ | `/how-it-works` | anyone | Grading method, human review, fake door, accuracy statement | Accuracy comes from the newest **scored** run only | browser |
| ✅ | `/reviewer/login` | anyone | Password form | | browser |
| ✅ | `/reviewer` | reviewer | Queue of AI passes waiting for review, oldest first | Redirects to login without a session | browser |
| ✅ | `/reviewer/[id]` | reviewer | Files, AI scores and draft feedback; approve/reject form. For a live session: integrity signals (time, camera off, tab away, pastes, typed, helper questions, runs), timeline, paste list, helper chat, code history replay | 404 unless the submission is a pending review; signals are shown as information, nothing auto-fails | browser |
| ⬜ | `/challenges/[id]/live` | signed-in student | Camera check and the rules before starting a live session | Redirects to `/login` when signed out. Built by another branch, verify after merge | |
| ⬜ | `/session/[id]` | the session's owner | Live workspace: editor, timer, AI helper | 404 for anyone but the owner (by email); an expired session is submitted on open. Built by another branch, verify after merge | |
| ✅ | `/reviewer/metrics` | reviewer | Funnel and the roadmap validation-3 check | Redirects to login without a session | browser |
| ✅ | 404 page | anyone | Branded "check you copied the whole link" | | browser |

## 2. Server actions (POST)

| Status | Action | Called from | Input | Auth | Rules enforced on the server | V-case | Checked by |
|---|---|---|---|---|---|---|---|
| ✅ | `submitSolution` | challenge page | challengeId, files (name and email come from the session) | signed-in student | Upload rules (README, ≤5 code files, ≤100 KB, allowed types, UTF-8, no NUL bytes); max 2 attempts per normalised email, an open live session counting as one (guard added 2026-11-30, no unit test); grade on submit; redirect to `/r/[token]` | V-A1–A3, V-B1–B3 | 23 + 9 unit tests, browser |
| ✅ | `retryAssessment` | result page | token | the token | Only when status is `unavailable`; never uses up an attempt | V-B3 | browser |
| ✅ | `chooseCertification` | result page | token, choice | the token | Only for an AI pass **approved** by a reviewer; once only, enforced in the atomic DB update, so a double click can't issue two certificates | V-C1, V-C2 | unit tests (memory + MongoDB), browser |
| ✅ | `reviewerLogin` | login page | password | | Timing-safe compare; httpOnly, sameSite=strict, 8 h cookie (secure in production); fails closed if the env vars are missing in production; 1.5 s delay on a wrong password | security | browser |
| ✅ | `studentSignup` | `/signup` | name, email, password, next | | Email normalised and unique (unique index in the `users` collection); password ≥ 8 characters, stored only as a salted scrypt hash; then the same session cookie as sign-in | | unit tests, Atlas check, browser |
| ✅ | `studentLogin` | `/login` | email, password, next | | One message for unknown email and wrong password, same timing (dummy hash) plus a 1.5 s delay on failure; signed httpOnly cookie (sameSite=lax, 30 days); fails closed without `SESSION_SECRET` in production; cookies from the old placeholder no longer verify | | unit tests, browser |
| ✅ | `updateProfile` | `/me/edit` | name, headline, location, github, linkedin, website, isPublic | student | Length limits; links must be http(s), GitHub/LinkedIn must be on their own domain; public id created once and kept; a name change refreshes the session | | unit tests, browser |
| ✅ | `studentLogout` | header | none | student | Clears the cookie | | browser |
| ✅ | `reviewerLogout` | reviewer pages | none | reviewer | Clears the cookie | | browser |
| ✅ | `startLiveSession` | `/challenges/[id]/live` | challengeId | student | Resumes the running session for that challenge, or starts one (uses an attempt; max 2); 90-minute deadline; an expired unfinished one is submitted first | | unit tests |
| ✅ | `submitLiveSession` | `/session/[id]` | id, files | the session's owner | Saves the files (upload rules) then submits once, atomically, so a double click can't submit twice; grades; redirect to `/r/[token]` | | unit tests |
| ✅ | `reviewerDecision` | review page | id, decision, reviewerName, feedbackFinal, reason | reviewer | Only a pending review of an AI pass; reject needs a reason; atomic | V-C3 | unit tests, browser |

## 3. API routes

| Status | Route | Who | Returns | Checked by |
|---|---|---|---|---|
| ✅ | `GET /api/health` | anyone | `{ ok, version, db, grader, promptVersion }`, no secrets | curl |
| ✅ | `POST /api/session/[id]/save` | the session's owner | Autosave: files validated with the upload rules; events sanitised (known types only, ≤200 per save); snapshot at most once a minute; 401 signed out, 404 not yours, 409 once submitted | unit tests |
| ⬜ | `POST /api/session/[id]/hint` | the session's owner | AI helper: ≤30 questions per session, ≤1000 chars each; chat saved to the session; gives hints, never the solution. Built by another branch, verify after merge | |

## 4. Outgoing calls (the app is the client)

| Status | Call | Rules |
|---|---|---|
| ⚠️ | `POST generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` | temperature 0, JSON schema, 25 s timeout, files sent as untrusted data; invalid output → `unavailable`, never pass. **Not yet called with a real key** |
| ✅ | MongoDB (`MONGODB_URI`) | Indexes created on connect; a failed connect is retried on the next request |

## 5. Cross-cutting, needed before the hand-in

| Status | Item | Why |
|---|---|---|
| ✅ | Security headers: `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (checked with curl) | Result links carry a secret token; without a referrer policy it can leak to any outside site a student clicks |
| ✅ | `noindex` on the certificate page (checked) | A certificate should be public by link, not found through search engines |
| ✅ | Slow down wrong reviewer passwords (1.5 s per try) | The reviewer password is the only thing protecting the queue |
| ⬜ | Deploy (B2), set the env vars, first real Gemini call (B4) | Needs the Atlas, Vercel and Gemini accounts |

## 6. Phase 2: deliberately not built

| Status | Endpoint | Note |
|---|---|---|
| ➖ | Google sign-in (OAuth), password reset by email | Accounts are email + password for now; a reset needs an email service |
| ➖ | Company sign-up, challenge and rubric editor | The two challenges are team-written examples |
| ➖ | Real payments | Fake door with a placeholder checkout: the click is recorded, and the certificate is free |
| ➖ | Feed, teams | Phase 2 in the roadmap |
| ➖ | Email notifications | Students keep their link; the page tells them to save it |
