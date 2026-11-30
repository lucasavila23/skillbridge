# ADR 0006: Unguessable capability URLs for results and certificates; opt-in public profile with a stable ID

- **Status:** Accepted
- **Date:** 2026-11-29 (`6fb06fa`); public profile 2026-11-30 (`877aff3`, PR #36)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

Identity is a **[Team decision 2026-11-12]** in [specs/tech-stack.md](../../specs/tech-stack.md): "unguessable result and certificate links". The design's rule is: "Private result link shown on screen … no email" ([design](../superpowers/specs/2026-11-12-certification-feature-design.md)). Two different audiences read these pages:

- The **student** reads the private result page: scores, feedback, the fake-door choice.
- **Employers** read the **certificate**, which is meant to be shared.

Later, students also wanted a page listing all their certificates (PR #36).

## Decision

**Capability tokens.** `newToken()` returns 32 bytes from `crypto.randomBytes` as base64url, 43 characters (`src/lib/store.ts:12`). It is used for:

| Token | Where it is set | Where it is read |
|---|---|---|
| Result link `/r/<resultToken>` | `store.ts:37` | `getByResultToken`, `store.ts:52–54` |
| Certificate link `/c/<certificate.token>`, a separate token minted only when the student certifies | `store.ts:99` | `getByCertToken`, `store.ts:60–62` |
| Live session ID | `session.ts:96` | `loadOwned`, which also checks the owner |

Submission IDs are the first 16 characters of a token (`store.ts:33`). Unique indexes on both tokens ([ADR 0003](0003-mongodb-atlas-with-memory-fallback.md)). An unknown token returns the branded 404.

**Keep tokens out of logs and search:**

- `Referrer-Policy: no-referrer` app-wide, so a token is not sent to sites linked from the page (`next.config.ts:5–14`).
- `robots: { index: false }` on the result, certificate, checkout, profile, auth, session and reviewer pages (e.g. `r/[token]/page.tsx:9`, `c/[token]/page.tsx:9`, `u/[id]/page.tsx:10`).

**Public profile, opt-in.**

- `/u/<publicId>` returns 404 unless `isPublic` is true (`u/[id]/page.tsx:15`). It shows issued certificates only: never the email, failed attempts or files ([docs/endpoints.md](../endpoints.md)).
- `publicId` is 12 characters of a fresh token, created the first time the profile is made public and then kept (`actions.ts:106–107`). Turning the profile off and on keeps the same link.
- Unique sparse index on `publicId` (`db.ts:123`).
- Profile links are cleaned server-side: `http(s)` only, and GitHub and LinkedIn links must use their own domains (`profile.ts:65–97`).

## Alternatives considered

Rejection reasons below are Rationale (engineering assessment) unless a row says it is a team decision.

| Alternative | Why rejected |
|---|---|
| Sequential or Mongo `ObjectId`s in URLs | Guessable or partly predictable; anyone could walk other students' results. |
| Require login to view results | Was not possible before accounts existed ([ADR 0004](0004-student-accounts-scrypt-and-signed-cookie.md)), and still not wanted: employers must open certificates without an account. |
| One token for result and certificate | Sharing the certificate would hand out the private result page and the fake-door action. |
| Public profile at `/u/<email or name>` | Leaks the email, or lets people enumerate profiles. A random ID decouples the link from personal data. |
| Regenerate `publicId` on every toggle | Would break links students already shared; a student who wants it gone turns the profile off (the URL 404s). |

## Consequences

**Good**

- 256-bit tokens are not guessable; access control is one indexed lookup.
- Certificates can be shared without an account; results stay private by default.

**Bad / known limits**

- **Bearer semantics.** Anyone who holds a result link can view it and make the one-time certify choice. Links cannot be revoked or expired; there is no "rotate my link".
- `noindex` only asks crawlers not to index; a token pasted publicly is still public.
- The public profile ID has 72 bits, enough against guessing but shorter than the other tokens.
- `publicId` creation is read-then-write and can race ([ADR 0003](0003-mongodb-atlas-with-memory-fallback.md)).
- Tokens still appear in Vercel request logs and browser history.

## Implementation

`src/lib/store.ts:12`, `33–62`, `97–110`; `src/app/actions.ts:96–116`; `src/app/u/[id]/page.tsx`; `next.config.ts:5–17`. Commits `6fb06fa` (tokens), `1cb1495` (headers, certificate `noindex`), `877aff3` (public profile, PR #36).

## Revisit when

- Results contain anything more sensitive than scores and feedback, or a link leak is reported: require the owner's session for `/r/…` and keep tokens only for certificates.
- Employers need verification at scale: add a verification endpoint or a signed certificate rather than relying on the URL alone.
