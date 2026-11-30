# SkillBridge architecture

Updated 2026-11-30, branch `final-evidence`. Covers the Phase 1 prototype in `prototype/web`: upload and AI grading, human review and fake-door certificate, and the timed live coding session. Decisions are recorded as ADRs in [`docs/adr/`](adr/); this document describes how the parts fit together and links each decision by number.

Product context: [mission](../specs/mission.md), [roadmap](../specs/roadmap.md). Feature specs: [submit and AI grading](../specs/2026-11-29-submit-and-ai-grading/requirements.md), [reviewer and certificate](../specs/2026-11-29-reviewer-and-certificate/requirements.md), [live coding session](../specs/2026-11-30-live-coding-session/requirements.md). Route-by-route checklist: [endpoints.md](endpoints.md). Security record: [security.md](../specs/security.md).

## 1. Summary

One Next.js 16 App Router application ([ADR 0001](adr/0001-nextjs-single-full-stack-app.md)) deployed on Vercel ([ADR 0002](adr/0002-vercel-hosting.md)), backed by one MongoDB Atlas database with three collections ([ADR 0003](adr/0003-mongodb-atlas-with-memory-fallback.md)). Writes go through server actions and three small route handlers. Gemini is called over REST for two jobs: scoring a submission against a fixed rubric, and giving hints in a live session ([ADR 0011](adr/0011-gemini-as-grader.md)). The model only scores; code decides pass or fail ([ADR 0010](adr/0010-ai-scores-code-decides.md)), and a person approves every pass before a certificate can exist ([ADR 0005](adr/0005-reviewer-shared-password.md)). Students sign in with email and password ([ADR 0004](adr/0004-student-accounts-scrypt-and-signed-cookie.md)); results and certificates are reached through unguessable links ([ADR 0006](adr/0006-capability-urls-and-public-profile.md)).

The live session runs entirely in the student's browser except for autosave, hints and submit: CodeMirror for editing ([ADR 0016](adr/0016-codemirror-over-monaco.md)), Pyodide in a Web Worker for running Python ([ADR 0015](adr/0015-pyodide-in-browser-python.md)), and an event log of pastes, tab switches and camera on/off instead of video ([ADR 0017](adr/0017-integrity-log-not-video.md)).

## 2. System context

```mermaid
flowchart LR
  student([Student<br/>browser])
  reviewer([SkillBridge reviewer<br/>browser])
  recruiter([Recruiter<br/>browser])

  subgraph vercel[Vercel]
    app[SkillBridge<br/>Next.js app]
  end

  mongo[(MongoDB Atlas<br/>submissions · users · sessions)]
  gemini[[Google Gemini API<br/>generateContent]]
  cdn[[jsDelivr CDN<br/>Pyodide 0.27.2]]
  repo[(Git repo<br/>challenges/*.json<br/>ground-truth/ · evals/)]

  student -- "sign up, upload, live session,<br/>result link /r/token" --> app
  reviewer -- "password, queue,<br/>approve / reject" --> app
  recruiter -- "certificate link /c/token,<br/>public profile /u/id" --> app
  app -- "MONGODB_URI" --> mongo
  app -- "GEMINI_API_KEY<br/>score + hint" --> gemini
  student -. "loads Python runtime<br/>(runs locally)" .-> cdn
  repo -. "bundled at build time" .-> app
```

Challenges, rubrics and the eval result (`evals/latest.json`) are files in the repo, imported at build time. Nothing outside the three collections is written at runtime.

## 3. Components

```mermaid
flowchart TB
  subgraph browser[Browser]
    pages[Server-rendered pages<br/>src/app/**/page.tsx]
    forms[Forms<br/>components/forms.tsx]
    ws[Workspace<br/>components/session/Workspace.tsx]
    cm[CodeMirror editor]
    worker[Pyodide Web Worker<br/>pyodide-worker.ts]
    helperui[HelperPanel]
    errpage[error.tsx<br/>stale-deploy reload]
  end

  subgraph server[Next.js server on Vercel]
    actions[Server actions<br/>src/app/actions.ts]
    save[POST /api/session/id/save]
    hint[POST /api/session/id/hint]
    health[GET /api/health]

    subgraph lib[src/lib]
      auth[student-auth · reviewer-auth · passwords]
      rules[submission-rules]
      store[store]
      session[session]
      assessor[assessor + rubric]
      helper[helper]
      integrity[integrity]
      profile[profile]
      challenges[challenges]
      db[db]
    end
  end

  mongo[(MongoDB Atlas)]
  gemini[[Gemini]]

  forms --> actions
  ws --> save
  ws -- submitLiveSession --> actions
  helperui --> hint
  ws --> cm
  ws --> worker

  actions --> auth & rules & store & session & assessor & profile
  save --> auth & session
  hint --> auth & session & helper
  health --> db & assessor
  pages --> store & session & integrity & profile & challenges & auth

  session --> store & assessor & rules & db
  store --> db & challenges
  assessor --> gemini
  helper --> gemini
  db --> mongo
```

## 4. Module map

### 4.1 `src/lib`

Dependencies are the module's own imports inside `src/lib` (type-only imports included). Arrows point from a module to what it uses.

| Module | Responsibility | Depends on | Tests |
|---|---|---|---|
| `types.ts` | Shared types: `Challenge`, `Criterion`, `Submission`, `LiveSession`, `SessionEvent`, `IntegritySummary`. No logic. | none | n/a |
| `db.ts` | The only module that talks to MongoDB. One `MongoClient` per server process, created lazily; indexes created on first use. Exposes three narrow interfaces (`Coll`, `Users`, `Sessions`), each with an in-memory implementation used when `MONGODB_URI` is unset. A failed connect is not cached, so the next request retries. | `types`, `mongodb` | through `store`, `session`, `passwords` tests |
| `challenges.ts` | Loads the six challenge JSON files at build time; `getChallenge`, `totalMax`. | `types`, `challenges/*.json` | `challenges.test.ts` |
| `submission-rules.ts` | Upload rules: one `README.md`, at most 5 other files, 100 KB total, allowed extensions, strict UTF-8, no NUL bytes, no duplicate names. Shared by uploads, autosave and the client-side form check. | none | `grading.test.ts` (V-A2) |
| `rubric.ts` | `validateScores` (model output accepted only if every criterion is scored exactly once, integer, in range, with a reason) and `decide` (pass only when every must-pass criterion meets its minimum and the total meets the pass mark). | `types` | `grading.test.ts` (V-B1, V-B2) |
| `assessor.ts` | Builds the grading prompt (`PROMPT_VERSION = "assessor-v2"`), calls Gemini with a JSON response schema at temperature 0 and a 25 s timeout, and maps every failure to `unavailable`. `pickCaller` chooses Gemini, the local demo heuristic, or nothing. | `types`, `rubric` | `grading.test.ts` (V-B3), `assessor.test.ts` |
| `store.ts` | Submission lifecycle: create (with the 2-attempt limit), save assessment, review decision, certification choice, lookups by token, reviewer funnel. All state guards live in the atomic update filter. Holds the local demo seed. | `types`, `challenges`, `assessor` (prompt version), `db` | `store.test.ts` (V-A1, V-A3, V-C1–V-C3) |
| `session.ts` | Live session lifecycle: start or resume, ownership check, autosave validation, event sanitising, integrity summary, expiry, and `finish` (submit once, then create and grade a normal submission). | `db`, `challenges`, `assessor`, `store`, `submission-rules`, `types` | `session.test.ts` |
| `helper.ts` | AI helper: question limits, prompt with delimited untrusted sections, Gemini call (20 s timeout), and the output filter that replaces any fenced code block over 8 lines with a refusal. | `assessor` (model name), `types` | `helper.test.ts` |
| `integrity.ts` | Pure functions for the reviewer view: thresholds for "worth a second look", durations, timeline spans, the one-line queue summary. | `types` | `integrity.test.ts` |
| `profile.ts` | Per-challenge progress state for `/me` and `/u/[id]`; profile field cleaning (lengths, http(s) links, GitHub and LinkedIn host check). | `types`, `db` (type), `challenges`, `store` (`MAX_ATTEMPTS`) | `profile.test.ts` |
| `student-auth.ts` | Student cookie: HMAC-SHA256-signed `{name, email}`; `safeNext` against open redirects. Fails closed without `SESSION_SECRET` in production. | `node:crypto`, `next/headers` | `student-auth.test.ts` |
| `reviewer-auth.ts` | Shared reviewer password (timing-safe compare) and a fixed HMAC session value; `requireReviewer` guard. Fails closed without env vars in production. | `node:crypto`, `next/headers`, `next/navigation` | browser-checked only |
| `passwords.ts` | scrypt hashing with a random 16-byte salt; a dummy hash so an unknown email takes as long as a wrong password. | `node:crypto` | `passwords.test.ts` |
| `eval-score.ts` | Scores a ground-truth run: 2-of-3 majority per item, at least 90% of items, zero false-pass trials, every injection item fails every trial. | none | `eval-score.test.ts` (V-B4) |
| `accuracy.ts` | Reads `evals/latest.json` and produces the public accuracy sentence, or nothing if no scored run exists. | `evals/latest.json` | n/a |

```mermaid
flowchart LR
  types
  db --> types
  challenges --> types
  rubric --> types
  assessor --> rubric & types
  store --> db & challenges & assessor & types
  session --> db & store & assessor & challenges & submissionrules[submission-rules] & types
  helper --> assessor & types
  integrity --> types
  profile --> challenges & store & db & types
```

`submission-rules`, `eval-score`, `passwords`, `student-auth` and `reviewer-auth` have no `src/lib` dependencies. There are no cycles.

### 4.2 `src/app`

| Route | Kind | Who | Uses | Notes |
|---|---|---|---|---|
| `/` , `/challenges`, `/how-it-works` | page | anyone | `challenges`, `accuracy` | Static content plus the accuracy sentence. |
| `/signup`, `/login` | page | anyone | `forms` → `studentSignup`, `studentLogin` | `next` limited to relative paths. |
| `/challenges/[id]` | page | anyone; submit needs sign-in | `challenges`, `student-auth`, `forms` → `submitSolution` | `maxDuration = 60` (grading runs inside the action). |
| `/challenges/[id]/live` | page | student | `session.attemptsUsed`, `CameraCheck` → `startLiveSession` | Camera test and consent before an attempt is used. |
| `/session/[id]` | page | session owner | `session.loadOwned`, `Workspace` | Opening an expired session submits it; a submitted one redirects to its result. |
| `/r/[token]` | page | holder of the result link | `store`, `retryAssessment`, `chooseCertification` | Private result; every assessment, review and certification state. |
| `/r/[token]/checkout` | page | holder of the result link | `store.canChoose` | Fake-door checkout; no card data is collected. |
| `/c/[token]` | page | anyone with the link | `store.getByCertToken`, `accuracy` | Public certificate, separate token. |
| `/me`, `/me/edit` | page | student | `store.listByEmail`, `profile`, `db.users` | Progress, certificates, profile editing. |
| `/u/[id]` | page | anyone with the link | `db.users.findByPublicId`, `store.listByEmail` | 404 unless public; issued certificates only. |
| `/reviewer/login` | page | anyone | `reviewerLogin` | |
| `/reviewer`, `/reviewer/[id]`, `/reviewer/metrics` | page | reviewer | `requireReviewer`, `store`, `db.sessions`, `integrity`, `IntegrityPanel` | Queue, detail with integrity signals and code replay, funnel. |
| `actions.ts` | server actions | per action | `store`, `assessor`, `session`, auth modules, `submission-rules`, `profile` | Every action checks its own auth and validates its own input. |
| `api/session/[id]/save` | route handler | session owner | `session.loadOwned`, `session.save` | Autosave; 401 / 404 / 409 / 400. |
| `api/session/[id]/hint` | route handler | session owner | `session.loadOwned`, `helper`, `db.sessions.pushChat` | Helper; 401 / 404 / 409 / 400 / 429 / 502. |
| `api/health` | route handler | anyone | `db`, `assessor` | `{ ok, version, db, grader, promptVersion }`, no secrets. |
| `error.tsx` | error boundary | anyone | `next/navigation` | Reloads once when a stale page calls an unknown server action ([ADR 0009](adr/0009-deployment-skew-stale-server-actions.md)). |

## 5. Data model

All three collections live in the database named by `MONGODB_DB` (default `skillbridge`). Indexes are created idempotently on the first connection of each server process (`db.ts`). Without `MONGODB_URI`, each collection is a `Map` in process memory with the same interface, seeded with one demo submission per page state outside production.

### 5.1 `submissions`

One document per graded attempt, from upload or from a live session. Assessment, review, certification choice and certificate are embedded, so each state change is a single-document atomic update.

| Field | Type | Meaning |
|---|---|---|
| `_id`, `id` | string (16 chars) | Same value; random. Used by reviewer URLs. |
| `resultToken` | string (43 chars, base64url of 32 random bytes) | Capability for `/r/[token]`. |
| `challengeId`, `challengeVersion` | string | Challenge and the version graded against. |
| `name`, `email` | string | From the signed student cookie, never the form. Email trimmed and lowercased. |
| `files` | `{name, content}[]` | Validated by `submission-rules` before insert. |
| `attempt` | number | 1 or 2. |
| `createdAt` | Date | |
| `assessment` | object | `status` `pending` / `done` / `unavailable`; `scores[]`, `decision` `pass` / `fail`, `feedbackDraft`, `provider`, `model`, `promptVersion`, `error`, `assessedAt`. |
| `review` | object, optional | `status` `pending` / `approved` / `rejected`; `reviewerName`, `reason`, `feedbackFinal`, `reviewedAt`. |
| `certification` | object, optional | `choice` `certify` / `decline`, `choseAt`. |
| `certificate` | object, optional | `token` (43 chars), `issuedAt`. Capability for `/c/[token]`. |
| `session` | object, optional | `id` of the live session and its `IntegritySummary`, frozen at submit. |

Indexes: `{resultToken: 1}` unique; `{"certificate.token": 1}` unique sparse; `{email: 1, challengeId: 1}` (attempt counting, `/me`); `{"review.status": 1, createdAt: 1}` (reviewer queue, oldest first).

Invariants and where they are enforced:

1. **`review` exists only if `assessment.decision` is `pass`.** `saveAssessment` adds `review: {status: "pending"}` only for a pass.
2. **A submission that has a `review` is never re-graded.** `saveAssessment` filters on `review: {$exists: false}`. In practice the first pass freezes the assessment.
3. **A review is decided once, and only for an AI pass.** `decideReview` filters on `assessment.decision: "pass"` and `review.status: "pending"`. A rejection needs a non-empty reason.
4. **`certification` exists only for an approved pass, and is set once.** `chooseCertification` filters on `assessment.decision: "pass"`, `review.status: "approved"`, `certification: {$exists: false}`. A double click matches nothing the second time.
5. **`certificate` exists if and only if `certification.choice` is `certify`.** Both are written in the same `$set`.
6. **At most 2 submissions per (`email`, `challengeId`).** Enforced by count-then-insert in `createSubmission`. Uploads are also refused first in `submitSolution` when `session.attemptsUsed` (submissions + an active live session) reaches 2, so an open session holds its attempt. Neither check is atomic (see [Known limits](#11-known-limits)).
7. **Every assessment records `promptVersion`**, and a `done` one records `provider` and `model`, so a result can be traced to the prompt and model that produced it.

### 5.2 `users`

| Field | Type | Meaning |
|---|---|---|
| `_id` | string (43 chars) | Random. |
| `email` | string | Normalised; the account key. |
| `name` | string | ≤ 100 chars. |
| `passwordHash` | string | `scrypt$<salt>$<hash>`, base64url. |
| `createdAt` | Date | |
| `headline`, `location`, `github`, `linkedin`, `website` | string, optional | Cleaned by `profile.cleanProfile`; links are http(s) only, GitHub and LinkedIn on their own domains. |
| `isPublic` | boolean, optional | Opt-in public profile. |
| `publicId` | string (12 chars), optional | Created the first time the profile is made public, then kept, so shared links keep working. |

Indexes: `{email: 1}` unique (sign-up maps duplicate-key error 11000 to `EMAIL_TAKEN`); `{publicId: 1}` unique sparse.

Invariants: one account per email (unique index); the plain password is never stored; `/u/[id]` renders only when `isPublic` is true and shows only issued certificates.

### 5.3 `sessions`

| Field | Type | Meaning |
|---|---|---|
| `_id`, `id` | string (43 chars) | Same value; random. Used in `/session/[id]`; access also requires the owner's email. |
| `email`, `name` | string | Owner, from the signed cookie. |
| `challengeId` | string | |
| `startedAt`, `deadline` | Date | `deadline = startedAt + 90 min`. |
| `status` | `active` / `submitted` | |
| `files` | `{name, content}[]` | Latest autosave; always passes the upload rules. |
| `typedChars` | number | Sum of typed characters reported by the browser. |
| `events` | `SessionEvent[]` | `paste` (file, chars, lines), `tab-hidden`, `tab-visible`, `camera-off`, `camera-on`, `run`; `t` is browser epoch ms. |
| `chat` | `{role, text, t}[]` | Helper questions and replies, in pairs. |
| `snapshots` | `{t, files}[]` | Code history for the reviewer's replay. |
| `submittedAt`, `resultToken` | optional | Set together when the session is submitted; `resultToken` is the token of the submission it became. |

Index: `{email: 1, challengeId: 1, startedAt: -1}` (find the newest session per student and challenge).

Invariants and where they are enforced:

1. **`status` goes from `active` to `submitted` once.** `markSubmitted` filters on `status: "active"`; a second call matches nothing and `finish` returns the existing `resultToken`.
2. **Only an active session changes.** `save` and `pushChat` filter on `status: "active"`.
3. **Bounded growth.** At most 200 events and 50,000 typed characters accepted per save; at most 3,000 events and 200 snapshots stored (`$slice`); at most one snapshot per minute, and only when files changed; at most 30 helper questions of 1,000 characters each.
4. **Unknown event types are dropped** by `cleanEvents` before storage; paste fields are coerced to bounded numbers and a 60-char file name.
5. **One running session per student and challenge.** `startOrResume` returns the active session instead of creating a second; an expired one is submitted first.

## 6. State machines

### 6.1 Submission assessment

```mermaid
stateDiagram-v2
  [*] --> pending: createSubmission
  pending --> done: assess() returns valid scores + feedback
  pending --> unavailable: no grader / HTTP error / timeout 25 s /<br/>invalid JSON / invalid scores / empty feedback
  unavailable --> done: retryAssessment (same files, no attempt used)
  unavailable --> unavailable: retryAssessment fails again
  state done {
    [*] --> pass: decide() = pass
    [*] --> fail: decide() = fail
  }
  done --> [*]
```

`decide()` runs in code over validated scores; the model is told not to decide and its opinion is never read. A `pending` submission has no retry path (see [Known limits](#11-known-limits)).

### 6.2 Review

```mermaid
stateDiagram-v2
  [*] --> pending: saveAssessment with decision = pass
  pending --> approved: reviewerDecision approve<br/>(reviewer name, edited feedback)
  pending --> rejected: reviewerDecision reject<br/>(reason required)
  approved --> [*]
  rejected --> [*]
```

An AI fail or an `unavailable` assessment never gets a `review` and never appears in the queue.

### 6.3 Certification choice (fake door)

```mermaid
stateDiagram-v2
  [*] --> notOffered
  notOffered --> offered: review.status = approved
  offered --> certified: "Certify for €15"<br/>certificate token issued, no charge
  offered --> declined: "No thanks"
  certified --> [*]
  declined --> [*]
```

`offered` is not stored; it is `canChoose(s)`: pass, approved, and no `certification` yet. `certified` and `declined` are the stored `certification.choice`.

### 6.4 Live session

```mermaid
stateDiagram-v2
  [*] --> active: startLiveSession (uses an attempt)
  active --> active: autosave every 10 s / hint / run (browser only)
  active --> submitted: submitLiveSession (manual)
  active --> submitted: browser auto-submit at 0:00
  active --> submitted: opened, saved to or restarted after deadline + 30 s
  submitted --> [*]: becomes a submission, graded as in 6.1
```

Every arrow into `submitted` goes through `session.finish`, which calls the atomic `markSubmitted` first, so only one submission is created however many paths race.

## 7. Key flows

### 7.1 Upload → grade → result

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant P as /challenges/[id]
  participant A as submitSolution (server action)
  participant R as submission-rules
  participant St as store
  participant As as assessor
  participant G as Gemini
  participant DB as MongoDB

  S->>P: choose files, Submit
  P->>A: POST (Next-Action) challengeId, files
  A->>A: getStudent() from signed cookie (else "Sign in")
  A->>R: checkSubmission(name, email, files)
  R-->>A: ok / reason
  A->>A: session.attemptsUsed (submissions + active live session)
  alt 2 attempts used (an open session counts)
    A-->>S: "You have used both attempts"
  end
  A->>St: createSubmission
  St->>DB: countDocuments(email, challengeId)
  alt 2 attempts used (only reached in a race)
    St-->>A: ATTEMPT_LIMIT
    A-->>S: "You have used both attempts"
  end
  St->>DB: insertOne (assessment.status = pending)
  A->>As: assess(challenge, files)
  As->>G: generateContent (system rules, delimited files, JSON schema, 25 s)
  G-->>As: JSON text
  As->>As: validateScores, decide
  As-->>A: done (pass/fail) or unavailable
  A->>St: saveAssessment (adds review.pending if pass)
  St->>DB: updateOne {_id, review: {$exists: false}}
  A-->>S: redirect /r/{resultToken}
  S->>P: GET /r/{token}: scores, feedback, state
```

### 7.2 Reviewer approve → certify → certificate

```mermaid
sequenceDiagram
  autonumber
  actor Rv as Reviewer
  actor S as Student
  actor Rc as Recruiter
  participant App as Next.js
  participant St as store
  participant DB as MongoDB

  Rv->>App: POST reviewerLogin (password)
  App-->>Rv: sb_reviewer cookie (httpOnly, sameSite=strict, 8 h)
  Rv->>App: GET /reviewer
  App->>St: listPendingReviews
  St->>DB: find {review.status: pending} oldest first
  Rv->>App: GET /reviewer/[id] (files, AI scores, draft, integrity panel)
  Rv->>App: reviewerDecision approve, name, edited feedback
  App->>App: requireReviewer
  App->>St: decideReview
  St->>DB: updateOne {_id, decision: pass, review.status: pending} $set review approved
  DB-->>St: matchedCount 1 (0 → NOT_REVIEWABLE)

  S->>App: GET /r/{resultToken}: approved, "Certify for €15" shown
  S->>App: GET /r/{token}/checkout (disabled card fields, no charge)
  S->>App: chooseCertification(token, certify)
  App->>St: chooseCertification
  St->>DB: updateOne {resultToken, pass, approved, certification absent}<br/>$set certification + certificate.token
  App-->>S: result page with certificate link /c/{certToken}
  S-->>Rc: shares /c/{certToken}
  Rc->>App: GET /c/{certToken}
  App->>St: getByCertToken
  App-->>Rc: name, challenge, rubric scores, reviewer feedback and name, method, accuracy
```

### 7.3 Live session: start → autosave → hint → submit → grade

```mermaid
sequenceDiagram
  autonumber
  actor S as Student
  participant W as Workspace (browser)
  participant Py as Pyodide worker
  participant App as Next.js
  participant Se as session.ts
  participant H as helper.ts
  participant G as Gemini
  participant DB as MongoDB

  S->>App: startLiveSession (camera on, consent ticked)
  App->>Se: startOrResume
  Se->>DB: latest(email, challengeId)
  alt active and not expired
    Se-->>App: same session id
  else none, or expired (finish it first)
    Se->>DB: count submissions < 2, insert session (deadline = now + 90 min)
  end
  App-->>S: redirect /session/{id}
  S->>App: GET /session/{id}
  App->>Se: loadOwned(id, email)
  App-->>W: files, deadline, chat

  loop every 10 s, on tab hide, on pagehide (sendBeacon)
    W->>App: POST /api/session/{id}/save {files, events, typedChars}
    App->>Se: loadOwned, save
    Se->>Se: checkFiles, cleanEvents, clamp typedChars
    Se->>DB: updateOne {_id, status: active} $set files, $inc typed, $push events/snapshot
    App-->>W: 200 / 400 rule broken / 409 submitted
  end

  S->>W: Run
  W->>Py: files, main (10 s limit, worker killed on timeout)
  Py-->>W: stdout / stderr

  S->>W: ask helper
  W->>App: POST /api/session/{id}/hint {question, files}
  App->>H: questionError (empty, > 1000 chars, > 30 questions)
  App->>H: askHelper
  H->>G: generateContent (rules, delimited files/history/question, 20 s)
  G-->>H: reply
  H->>H: tooMuchCode? replace with refusal
  App->>DB: pushChat {_id, status: active} [question, reply]
  App-->>W: reply (or 502 helper unavailable)

  alt Submit clicked, or clock reaches 0:00
    W->>App: POST save (force, flushes events)
    W->>App: submitLiveSession(id, files)
    App->>Se: loadOwned, save(files), finish
    Se->>DB: markSubmitted {_id, status: active} → submitted + resultToken
    Se->>Se: summarize(events, typed, chat)
    Se->>DB: createSubmission (session summary attached)
    Se->>G: assess (as in 7.1)
    Se->>DB: saveAssessment
    App-->>S: redirect /r/{resultToken}
  end
```

## 8. Trust boundaries

```mermaid
flowchart LR
  subgraph U[Untrusted]
    b[Browser input:<br/>form fields, uploads,<br/>autosave bodies, events,<br/>hint questions, URL tokens]
    m[Model output:<br/>grading JSON, helper text]
    c[Client-reported signals:<br/>pastes, tab, camera, typed]
  end
  subgraph T[Server, trusted]
    v[Validation in src/lib]
    d[(MongoDB)]
  end
  h([Human reviewer])
  b -->|rules, cleaners, signed cookies| v
  m -->|validateScores, decide, tooMuchCode| v
  c -->|cleanEvents, bounds; shown as information only| v
  v --> d
  d --> h
  h -->|approve / reject| d
```

| Untrusted input | Where it enters | Where it is checked | What the check guarantees |
|---|---|---|---|
| Identity claims | Every action and route | `getStudent()` verifies the HMAC on `sb_student` (timing-safe); `requireReviewer()` on every reviewer page and action | Name and email for submissions and sessions come from the signed cookie, never from a form field ([ADR 0004](adr/0004-student-accounts-scrypt-and-signed-cookie.md), [ADR 0005](adr/0005-reviewer-shared-password.md)). |
| Uploaded files | `submitSolution` | `checkSubmission` on the server (the client check in `forms.tsx` is only for UX) | One README, ≤ 5 other files, ≤ 100 KB, allowed extensions, valid UTF-8, no NUL, no duplicate names. |
| Autosaved files | `/api/session/[id]/save` | `session.save` → `checkFiles` (same rules) | A session can never hold a file set that an upload would refuse. |
| Integrity events, typed count | `/api/session/[id]/save` | `cleanEvents` (known types, ≤ 200 per save, numeric coercion), `typedChars` clamped to 0–50,000 per save | Bounded size and shape. **Not** authenticity: the browser can forge them ([ADR 0017](adr/0017-integrity-log-not-video.md)). |
| Hint question and files | `/api/session/[id]/hint` | `questionError` (non-empty, ≤ 1,000 chars, ≤ 30 per session); files capped at 10 entries, names at 100 chars; prompt capped at 30,000 chars of file text | Bounded cost per session. Request body size relies on the platform limit. |
| Student text inside prompts | `assessor.buildPrompt`, `helper.buildHelperPrompt` | `<<<` and `>>>` in file names, content, history and questions replaced with look-alike characters; system message declares the sections untrusted | A file cannot close the data section and speak as the prompt author ([ADR 0012](adr/0012-prompt-injection-defence.md)). |
| Grading output | `assess` | `JSON.parse`, `validateScores`, non-empty feedback; anything else is `unavailable`. `decide` computes pass/fail | A malformed, partial or manipulated reply can never produce a pass ([ADR 0010](adr/0010-ai-scores-code-decides.md)). |
| Helper output | `askHelper` | `tooMuchCode` replaces any fenced block over 8 lines with a fixed refusal | Limits solution leakage; does not catch unfenced code ([ADR 0018](adr/0018-ai-helper-hints-not-solutions.md)). |
| Capability tokens | `/r/[token]`, `/c/[token]`, `/session/[id]`, `/u/[id]` | 32 random bytes (43 chars) for result, certificate and session; 12 chars for public profile; sessions additionally require the owner's email; `Referrer-Policy: no-referrer` stops tokens leaking to other sites | Possession of the link is the authorisation for results and certificates ([ADR 0006](adr/0006-capability-urls-and-public-profile.md)). |
| Profile fields, redirects | `updateProfile`, sign-in `next` | `cleanProfile` / `cleanUrl` (length, http(s) only, host check); `safeNext` (relative paths only) | No `javascript:` links on public pages; no open redirect. |
| Student code execution | Run button | Runs only in the student's own browser, in a Web Worker, killed after 10 s ([ADR 0015](adr/0015-pyodide-in-browser-python.md)) | The server never executes student code. The Pyodide runtime itself is trusted from jsDelivr. |

The final trust boundary is human: no certificate can exist without a reviewer approving an AI pass ([ADR 0005](adr/0005-reviewer-shared-password.md), invariant 4 in 5.1).

Response headers on every route: `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (`next.config.ts`).

## 9. Failure modes

| Failure | Detection | Degradation | Data at risk |
|---|---|---|---|
| **Gemini down, slow, or returns garbage** | HTTP error, 25 s timeout (grading) or 20 s (helper), missing text, invalid JSON or scores | Grading: submission stored as `unavailable` with the error; the result page offers **Retry**, which re-grades the same files without using an attempt. Never a pass. Helper: the route returns 502 "The helper is unavailable right now"; the session, clock and autosave continue. `/api/health` reports which grader is configured but does not probe Gemini. | None. Files are stored before grading. |
| **No grader configured** | `pickCaller()` returns null (production without `GEMINI_API_KEY` and without `DEMO_GRADER=1`) | Every submission is `unavailable` ("No grader configured"); `/api/health` returns `ok: false`, `grader: "none"`. | None. |
| **MongoDB unreachable** | `serverSelectionTimeoutMS: 8000`; the rejected connection promise is cleared, so the next request reconnects | Uploads: "Could not save your submission. Try again." Pages: the error boundary shows "Something went wrong". Autosave: the request fails, the workspace shows "offline", keeps the unsent events in memory and retries every 10 s. Live submit: "Could not submit. Your work is saved; try again." `/api/health` returns `db: "down"`. | Work in the open tab since the last successful save, until the database returns. |
| **Deploy skew** (a page loaded before a deploy calls a server action whose id the new build no longer has) | `unstable_isUnrecognizedActionError` in `src/app/error.tsx` | The page reloads once automatically, guarded by a 30 s `sessionStorage` timestamp so it cannot loop; otherwise a "SkillBridge was just updated" message with a Reload button ([ADR 0009](adr/0009-deployment-skew-stale-server-actions.md)). Autosave and hints use route handlers with stable URLs and are not affected. Live submit catches the action's error itself, so the boundary never sees it; since 2026-11-30 its `.catch` checks `unstable_isUnrecognizedActionError` too and reloads. The files were already flushed through the save route, so nothing is lost; the student submits again on the new page. | None. |
| **Tab closed or browser crash mid-session** | `pagehide` | `navigator.sendBeacon` sends a last save. The deadline keeps running on the server ([ADR 0014](adr/0014-live-session-server-owned-timer.md), [ADR 0019](adr/0019-autosave-design.md)). Returning before the deadline resumes the same session with the last saved files and the same deadline. Returning after deadline + 30 s submits the last saved files and shows the result. | At most the edits since the last save (≤ 10 s, less if the beacon arrived). |
| **Time runs out** | Browser timer at 0:00; server `expired()` = now > deadline + 30 s | The browser auto-submits. If it cannot (offline, closed), the next open, save, hint or restart after the grace period submits the last saved files. The integrity summary is computed up to `min(now, deadline + 30 s)`. Saves after the grace period get 409. | Edits made offline near the deadline that never reached the server. |
| **Student code hangs or is slow** | 10 s timer in `runPython` after Pyodide signals start | The worker is terminated and recreated on the next run; the console shows "Stopped: took longer than 10 s". | None; files live in the editor. |
| **Pyodide CDN unreachable** | Worker `onerror` or `loadPyodide` rejection | Run shows "Could not load Python"; editing, autosave, hints and submit still work. | None. |
| **Camera denied or turned off** | `getUserMedia` rejection or track `ended` | Logged as `camera-off`; an overlay asks to turn it back on; the clock keeps running. Shown to the reviewer, never an automatic fail. | None. |
| **Double clicks and races on state changes** | Atomic filters | Second submit, review decision or certify click matches nothing and is ignored; the page re-renders the true state. | None. |

## 10. Testing strategy

Run from `prototype/web`: `npx vitest run`. Result on 2026-11-30 on this branch: **11 test files, 76 tests, all passing** (about 1 s).

| File | Tests | What it pins down |
|---|---|---|
| `grading.test.ts` | 23 | V-B1 code decides; V-B2 invalid model output rejected; V-B3 grader errors never pass; V-A2 upload rules |
| `store.test.ts` | 9 | V-A1/V-A3 attempts and tokens; V-C3 review guards and re-grade protection; V-C1/V-C2 fake door once only |
| `helper.test.ts` | 8 | Helper prompt delimiters and injection handling, `tooMuchCode`, question limits |
| `eval-score.test.ts` | 7 | V-B4 thresholds for a scored ground-truth run |
| `challenges.test.ts` | 7 | Every challenge file is well formed |
| `profile.test.ts` | 6 | Progress states, profile cleaning |
| `passwords.test.ts` | 5 | scrypt hashing, account uniqueness (memory store) |
| `student-auth.test.ts` | 4 | Cookie signing and tamper rejection, `safeNext` |
| `session.test.ts` | 3 | Integrity summary; session lifecycle (memory store) |
| `integrity.test.ts` | 3 | Reviewer-view helpers |
| `assessor.test.ts` | 1 | `buildPrompt` neutralises delimiters (written test-first for the `assessor-v2` fix) |

Approach ([ADR 0007](adr/0007-typescript-strict-and-vitest.md)):

- **Pure logic is tested directly**: rules, scoring, decisions, prompt construction, summaries. These are where a silent bug would pass a student who should fail.
- **Persistence is tested through the same interface production uses.** `store` and `session` tests run against the in-memory `Coll` / `Sessions` implementations in `db.ts`, which apply the same filter-then-update semantics as the MongoDB code. The MongoDB adapters themselves are thin and were checked against Atlas by hand ([endpoints.md](endpoints.md)).
- **The model is never called in unit tests.** `assess` takes the model call as a parameter, so tests inject replies (valid, malformed, throwing).
- **Model accuracy is measured separately**, not by unit tests: `npm run eval` runs the real `assess()` three times on each human-labelled ground-truth sample and scores it with `eval-score.ts` ([ADR 0013](adr/0013-ground-truth-evaluation.md)). Only a real run (not `--demo`) writes `evals/latest.json`, which feeds the public accuracy sentence.
- **UI and end-to-end flows are checked in the browser**, recorded per route in [endpoints.md](endpoints.md). There is no committed component or end-to-end suite.
- **CI:** `.github/workflows/ci.yml` (added 2026-11-30) runs `tsc --noEmit`, ESLint, Vitest and `next build` on every push to `main` and every PR. It has not run yet; the first run is the next push. Before it, tests ran locally before merging.

## 11. Known limits

Product and evidence:

1. **The grader's accuracy has not been measured yet.** `ground-truth/labels.json` is empty and `evals/latest.json` has `date: null`, so roadmap validation 1 (≥ 18 of 20, 0 false passes) is open and the certificate says the check has not run.
2. **Integrity signals are self-reported by the browser** and can be forged. They inform the reviewer; they are not proof of authorship ([ADR 0017](adr/0017-integrity-log-not-video.md)).
3. **One shared reviewer password**, no per-person accounts; the reviewer types a name on each decision ([ADR 0005](adr/0005-reviewer-shared-password.md)).

Correctness edges found while writing this document:

4. **Attempt limit is count-then-insert**, so two simultaneous submits could both pass the check (marked `ponytail:` in `store.ts`). The 30-question helper cap is read-then-push in the same way.
5. **An upload and a live-session finish at the same instant can still exceed the limit.** The normal path is fixed (see "Fixed 2026-11-30" below), but the upload check and the session's `finish` are not one transaction. No unit test covers the upload guard.
6. **Grading runs inside the request.** If the function is killed between inserting the submission and saving the assessment, the submission stays `pending`, and retry is offered only for `unavailable`. Gemini's 25 s timeout keeps this well under the 60 s `maxDuration`, but there is no sweeper.
7. **Abandoned sessions are submitted only when the student comes back** (open, save, hint or restart). There is no scheduled job; until then the session counts as a used attempt and nobody reviews it.
8. **Event storage keeps the first 3,000 events** (`$slice` with a positive limit). A session that exceeds it loses its latest events, not its oldest.

Operational:

9. **No per-IP rate limiting.** Failed logins wait 1.5 s, which slows serial guessing only. New emails give new attempts.
10. **Free-tier Gemini** may use inputs for training; only safe test data should be sent ([security.md](../specs/security.md) §6).
11. **The Gemini key and reviewer password were shared in a team chat** and are pending rotation ([security.md](../specs/security.md) §6).
12. **Run supports Python only**; SQL and HTML challenges can be edited and submitted, not run. Pyodide loads from a third-party CDN.
13. **The in-memory store** (no `MONGODB_URI`) is per process and lost on restart; it exists for local development and tests only.

Fixed 2026-11-30 (kept for the record):

- **Uploads did not count a running live session as an attempt.** Up to `67ebe4d`, `submitSolution` counted submissions only. A student with one submission and an active session could upload a second; `finish` then marked the session submitted, `createSubmission` refused with `ATTEMPT_LIMIT`, and the session's `resultToken` pointed at no submission (404). Now `submitSolution` refuses the upload when `session.attemptsUsed` ≥ `MAX_ATTEMPTS`. Residual race: item 5.
- **Grading-prompt markers were not escaped.** A file containing `<<<END FILE>>>` could fake a block boundary. `buildPrompt` now neutralises `<<<`/`>>>`; `assessor.test.ts` failed before the fix and passes after; `PROMPT_VERSION = "assessor-v2"` ([ADR 0012](adr/0012-prompt-injection-defence.md)).
- **Live submit after a deploy failed until a manual reload.** The workspace's `.catch` now reloads on `unstable_isUnrecognizedActionError` ([ADR 0009](adr/0009-deployment-skew-stale-server-actions.md)).

## 12. Decision records

| ADR | Decision |
|---|---|
| [ADR 0001](adr/0001-nextjs-single-full-stack-app.md) | One Next.js App Router app for pages, writes and APIs |
| [ADR 0002](adr/0002-vercel-hosting.md) | Host on Vercel with per-commit previews and a visible version label |
| [ADR 0003](adr/0003-mongodb-atlas-with-memory-fallback.md) | MongoDB Atlas through one cached client, with an in-memory fallback and atomic guarded updates |
| [ADR 0004](adr/0004-student-accounts-scrypt-and-signed-cookie.md) | Student accounts with scrypt passwords and an HMAC-signed stateless cookie |
| [ADR 0005](adr/0005-reviewer-shared-password.md) | Reviewer access through one shared password and a separate strict cookie |
| [ADR 0006](adr/0006-capability-urls-and-public-profile.md) | Unguessable capability URLs for results and certificates; opt-in public profile with a stable ID |
| [ADR 0007](adr/0007-typescript-strict-and-vitest.md) | TypeScript strict mode and Vitest unit tests on pure `lib` functions, test-first for bug fixes |
| [ADR 0008](adr/0008-tailwind-single-accent-and-accessibility-basics.md) | Tailwind v4 with a single emerald accent, and accessibility basics in shared components |
| [ADR 0009](adr/0009-deployment-skew-stale-server-actions.md) | Recover from deployment skew with one guarded reload in the root error boundary |
| [ADR 0010](adr/0010-ai-scores-code-decides.md) | The AI scores, code decides, a person approves |
| [ADR 0011](adr/0011-gemini-as-grader.md) | Gemini as the grader, configured for repeatable, fail-safe calls |
| [ADR 0012](adr/0012-prompt-injection-defence.md) | Prompt-injection defence: student text is delimited, neutralised data |
| [ADR 0013](adr/0013-ground-truth-evaluation.md) | Ground-truth evaluation harness with human labels and fixed thresholds |
| [ADR 0014](adr/0014-live-session-server-owned-timer.md) | The live session is a server-owned timed sitting |
| [ADR 0015](adr/0015-pyodide-in-browser-python.md) | Run student Python in the browser with Pyodide in a Blob Web Worker |
| [ADR 0016](adr/0016-codemirror-over-monaco.md) | CodeMirror 6 (`@uiw/react-codemirror`) as the session editor, not Monaco |
| [ADR 0017](adr/0017-integrity-log-not-video.md) | An integrity log instead of video recording |
| [ADR 0018](adr/0018-ai-helper-hints-not-solutions.md) | An AI helper that gives hints, never the solution |
| [ADR 0019](adr/0019-autosave-design.md) | Autosave every 10 s plus a beacon on page hide, guarded on the server |
