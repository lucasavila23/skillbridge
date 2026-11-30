# Task group G: review, fake door, certificate

**Goal:** a reviewer approves passes and edits the feedback. An approved student can "Certify for €15" (a fake door), which issues a public certificate.

**Files allowed:** `src/lib/reviewer-auth.ts`, `src/lib/store.ts` (state rules), `src/app/reviewer/`, `src/app/c/`, `src/app/actions.ts` (reviewer and certify actions), and their tests.

**Limits:** payment never buys a pass. Certify works only after a pass, an approval and no previous choice, and only once. No card data. No email on the certificate.

**Done-check:** V-C1, V-C2 and V-C3 pass in `npm test`. V-C4 (reviewer pages need the password) and V-C5 (an unknown certificate token gives 404) were checked by route and browser runs ([build log](../docs/build-log.md)). They have no named unit test.

**Delivered:**
- G1–G5: `6fb06fa`. The state rules moved into atomic DB filters in `2218a4a`.
- Certificate noindex and a login delay: `1cb1495`.
- G6 metrics: a reviewer metrics page instead of `npm run metrics` (`18ccaba`).
- Student accounts, profile and reviewer-feedback notices: PRs #35–#37.
