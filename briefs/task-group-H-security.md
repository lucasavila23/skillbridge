# Task group H: security record

**Goal:** a recorded secret scan of the full history and a security record with threats and mitigations.

**Files allowed:** `specs/security.md`. Read-only access to everything else.

**Limits:** never print secret values; report file, commit and length only. Do not rewrite history. If a secret is found, stop and tell a person.

**Done-check:** the scan method and result, with date and commit, are in `specs/security.md`. Each mitigation cites a file and line or a test.

**Delivered:**
- Security headers and the login delay: `1cb1495`.
- H1 and H2: `specs/security.md`, written 2026-11-30, in the `final` commit. The scan found no secrets.
- Fixed 2026-11-30 (`final` commit): grading-prompt marker escaping (`assessor-v2`, test-first) and the upload attempt guard for open live sessions (no unit test). CI: `.github/workflows/ci.yml`; its first run passed on PR #40 (2026-11-30, 43 s).
- H3 safe test data: samples and tests use made-up names and reserved test domains (`example.com`, `.test`). No real addresses are in the source, samples or challenges.
