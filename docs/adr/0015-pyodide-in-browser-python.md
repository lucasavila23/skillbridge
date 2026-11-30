# ADR 0015: Run student Python in the browser with Pyodide in a Blob Web Worker

- **Status:** Accepted
- **Date:** 2026-11-30 (`67f5486`, merged `a3459f1`, PR #38 `c7a12c4`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

A live coding session without a Run button is not realistic: students need to try their code. Running arbitrary student code is the most dangerous thing a web app can do. The app is on Vercel serverless functions with a free-tier budget and no infrastructure team. Only Python challenges need to run. SQL and HTML challenges are edited and submitted, not run ([requirements](../../specs/2026-11-30-live-coding-session/requirements.md), Exclusions).

## Decision

- Run Python **in the student's own browser** with Pyodide (CPython compiled to WebAssembly), pinned to `v0.27.2` from `cdn.jsdelivr.net`.
- Pyodide runs in a **Web Worker created from a Blob URL**, so the editor UI stays responsive and no bundler configuration is needed.
- All session files are written to `/session` in Pyodide's virtual filesystem, so imports between files work. Student modules are dropped from `sys.modules` before each run, and the main file runs with `runpy.run_path(..., run_name="__main__")`. Packages are loaded from imports.
- **10 s kill:** a timer starts once the code begins running (after Pyodide and packages load). On expiry the worker is `terminate()`d and recreated on the next run. An infinite loop cannot freeze the page.
- Tracebacks are trimmed to the student's own frames.
- **No student code ever runs on our server.** Grading reads the code and does not execute it ([ADR 0010](0010-ai-scores-code-decides.md)).

## Alternatives considered

- **Hosted judge (for example Judge0).** Rejected, *Rationale (engineering assessment)*: per-run cost or a self-hosted service to operate, an extra third party receiving student code, and network latency per run. None of that fits a free-tier pilot.
- **Self-hosted microVM sandboxes (for example Firecracker).** Rejected, *Rationale (engineering assessment)*: they need our own hosts. Vercel functions cannot host them. Running untrusted code on our side adds a large security surface (escape, resource abuse, outbound network) that a student pilot team cannot harden.
- **Execute in a Vercel function.** Rejected: no isolation from our secrets and database credentials, plus function time and size limits.
- **Pyodide on the main thread.** Rejected: a long-running loop would freeze the editor and timer, and there is no way to kill it.
- **No Run button.** Rejected: it does not reflect how people actually work.

## Consequences

Good:
- Zero server cost and zero server attack surface for execution. The worst a student's code can do is hurt their own tab.
- Works the same on every deploy. The pinned version keeps behaviour stable.

Bad / known limits:
- The first run downloads Pyodide (the UI says it takes "a few seconds"). If the CDN is blocked, Run fails, but submit still works ([validation](../../specs/2026-11-30-live-coding-session/validation.md)).
- Python only. Packages outside Pyodide's distribution, native extensions, `input()`-driven programs and real networking do not behave as in CPython. *(engineering assessment)*
- Run results are not trusted or stored. Only the `run` event is logged ([ADR 0017](0017-integrity-log-not-video.md)). Grading does not know whether the code ran.
- The worker shares the page's origin, so the student's code could make requests as that student. It can only reach what the student can already reach. *(engineering assessment)*
- Loading from a third-party CDN means jsDelivr sees the student's IP, and it is a supply-chain dependency with no subresource integrity check. *(engineering assessment)*
- Browser behaviour (Run output, 10 s stop) has no automated test. V5 is "manual, not yet recorded".

## Implementation

- `src/components/session/pyodide-worker.ts:3` `TIMEOUT_MS = 10_000`; `:6-38` worker source (`:7` pinned CDN URL, `:15-17` `/session` FS, `:22-29` `runpy`, `:32-35` traceback trim); `:43-65` `runPython()` (`:44` Blob worker, `:48-56` terminate + recreate, `:59` timer starts on `start`).
- `src/components/session/Workspace.tsx:251-258` Run button handler; `:392-399` button state (disabled while camera is off).
- Commits: `67f5486` (subagent A), merged `a3459f1`, PR #38 (`c7a12c4`).

## Revisit when

- Challenges need languages Pyodide cannot run, hidden tests, or execution results that count towards grading. Server-side sandboxing would then be justified, with its own security review.
- The CDN becomes unreliable for users (self-host the Pyodide files and add integrity hashes).
