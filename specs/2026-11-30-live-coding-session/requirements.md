# Live coding session: requirements

Version 1.0, 2026-11-30. Sub-feature 3, added to [Phase 1](../roadmap.md#current-behaviour) on 2026-11-30. Why: authorship was the strongest student pain (14/17) and Phase 1 did not address it. The session gives the reviewer signals about how the work was made. It is not proof of authorship. [Team decision 2026-11-30]

Sources: [endpoint checklist](../../docs/endpoints.md) (live-session rows), [`AGENTS.md`](../../AGENTS.md) (PR #38 build notes), code in `prototype/web/src/lib/session.ts`, `integrity.ts`, `helper.ts`, `src/components/session/`, `src/app/api/session/[id]/`. There is no separate design doc for this sub-feature; this file was written from the build.

## Why

**Problem.** The most common difficulty students report is explaining their personal contribution: 14/17 in the [student survey](../../evidence-log/validation/survey-summary-2026-10-12.md) (n = 17, unscreened). One interviewee froze when asked which parts of a class project they wrote ([claims changed](../../evidence-log/validation/claims-changed.md) row 4). An upload alone shows the result, not who made it or how. Recruiters ask for exactly this: R03 wants evidence the student understands the work and authorship checks, and the findings warn that authorship checks "must be explained, not just asserted" and that contribution logs "alone are not proven reliable attribution" ([recruiter comparison](../../evidence-log/validation/recruiter-comparison-findings-2026-10-26.md#findings-and-consequences)). Hence a timed sitting that records how the work was made and shows it to the reviewer as information, never as proof or an automatic fail.

Supporting context: students report short weekly capacity (12/17 at four hours or less, 0/17 at eight or more) and 7/17 say technical guidance would influence participation ([survey](../../evidence-log/validation/survey-summary-2026-10-12.md), Q5–Q6). A single 90-minute sitting with a hint-only helper is consistent with both.

**Why each scenario exists.**
- S1: the camera check and the attempt cost must be understood before the clock starts.
- S2: a reload or a second click must not burn a second attempt.
- S3: a live session is an attempt like an upload; otherwise it would bypass the 2-attempt limit.
- S4: session ids appear in URLs; ownership must also be checked against the signed-in account.
- S5: a live session must end in a submission the grader accepts, so the same upload rules apply while editing.
- S6: students need to test their code, and running it in their own browser means the server never executes untrusted code.
- S7: the helper must leave the work the student's own, or the integrity record is meaningless.
- S8: student files and questions are attacker-controlled and go straight into a prompt.
- S9: bounds keep the helper's cost and influence per session predictable.
- S10: a camera presence check without recording keeps the privacy cost low; only on/off times are kept.
- S11: the reviewer reads the summary, so it must add up correctly from the raw events, and junk events must not distort it.
- S12: a closed tab or crash must not lose work or restart the clock.
- S13: exactly one graded submission per session, whatever path ends it (button, timer, late return).
- S14: the signals are self-reported by the browser and can be forged, so they inform a human and never fail anyone automatically.

**Relies on:** [ADR 0003](../../docs/adr/0003-mongodb-atlas-with-memory-fallback.md), [ADR 0004](../../docs/adr/0004-student-accounts-scrypt-and-signed-cookie.md), [ADR 0006](../../docs/adr/0006-capability-urls-and-public-profile.md), [ADR 0009](../../docs/adr/0009-deployment-skew-stale-server-actions.md), [ADR 0010](../../docs/adr/0010-ai-scores-code-decides.md), [ADR 0011](../../docs/adr/0011-gemini-as-grader.md), [ADR 0012](../../docs/adr/0012-prompt-injection-defence.md), [ADR 0014](../../docs/adr/0014-live-session-server-owned-timer.md), [ADR 0015](../../docs/adr/0015-pyodide-in-browser-python.md), [ADR 0016](../../docs/adr/0016-codemirror-over-monaco.md), [ADR 0017](../../docs/adr/0017-integrity-log-not-video.md), [ADR 0018](../../docs/adr/0018-ai-helper-hints-not-solutions.md), [ADR 0019](../../docs/adr/0019-autosave-design.md).

## User outcome

A signed-in student solves a challenge in one timed 90-minute sitting in the browser. They write files, run Python, and can ask an AI helper for hints. The camera must be on but nothing is recorded. When they submit, or time runs out, the work is graded like an upload. The reviewer then sees integrity signals next to the code.

## Scope

- Start page `/challenges/[id]/live`: camera test, "I understand: one sitting of 90 minutes, the clock does not pause, and starting uses one of my 2 attempts", start button enabled only with camera on and the box ticked.
- `startLiveSession`: resumes the running session for that challenge or starts one. Starting uses an attempt (max 2, shared with uploads). An expired unfinished session is submitted first.
- Workspace `/session/[id]` (owner only): CodeMirror editor with tabs; add, rename and delete files; starter `main.py` (or `query.sql` / `index.html`) plus a README template. Timer.
- Run: Python only, in the browser via Pyodide 0.27.2 in a Web Worker; stopped after 10 s.
- AI helper (`POST /api/session/[id]/hint`): hints, never the solution. ≤ 30 questions per session, ≤ 1000 characters each. Prompt keeps student files, history and question in delimited untrusted sections, truncates files to about 30 KB, keeps the last 12 messages. A reply with a code block over 8 lines is replaced by a refusal. Chat is saved and shown to the reviewer.
- Camera: on/off is logged; the stream stays on the device and is never recorded or uploaded. If it goes off, an overlay asks to turn it back on; the clock keeps running.
- Integrity log: pastes and drops (file, characters, lines), tab hidden/visible, camera off/on, runs, typed characters. The server keeps only known event types, ≤ 200 per save.
- Autosave (`POST /api/session/[id]/save`) every 10 s: files checked with the upload rules; a code snapshot at most once a minute when files changed. 401 signed out, 404 not yours, 409 once submitted.
- Submit: `submitLiveSession` saves the last files, then submits once (atomic). At 0:00 the browser auto-submits. A save up to 30 s after the deadline still counts. Opening an expired session submits it.
- Grading: same rules and grader as [sub-feature 1](../2026-11-29-submit-and-ai-grading/requirements.md); the submission carries an integrity summary.
- Reviewer view on `/reviewer/[id]`: time used, camera-off time, tab-away count and time, pastes, typed volume, helper questions, runs; timeline; paste list; helper chat; code replay. Queue shows "Live session" or "Upload" with a one-line summary. Signals are information only; nothing auto-fails.

## Exclusions

- No video or audio recording, no face detection, no screen capture.
- No automatic fail or flag decision from integrity signals.
- Run supports Python only. SQL and HTML challenges can be edited and submitted, not run.
- No plagiarism or AI-text detection.
- No pause, no extra time.

## Scenarios

**S1. Start needs camera and consent.**
Given a signed-in student on `/challenges/[id]/live`,
when the camera is blocked or the box is unticked,
then Start is disabled. Signed out, the page redirects to `/login`.

**S2. Start once, resume after that.**
Given a student with a running session for a challenge,
when they start again,
then they get the same session, not a second one.

**S3. Starting uses an attempt.**
Given a student with 2 graded attempts on a challenge,
when they try to start a live session,
then it is refused with "You have used both attempts for this challenge."

**S4. Only the owner can open or save.**
Given a session that belongs to another student,
when someone opens, saves to or asks the helper on it,
then they get 404 (or 401 if signed out).

**S5. Multi-file editing within the upload rules.**
Given an active session,
when the student adds, renames or deletes files and autosave runs,
then valid file sets are saved; a set breaking the upload rules (for example no README) is refused.

**S6. Run Python in the browser.**
Given Python files in the session,
when the student clicks Run,
then the code runs in a Web Worker with the session files on disk, output appears in the console, and a run over 10 s is stopped.

**S7. Helper hints but never solves.**
Given a question to the helper,
when it answers,
then the reply explains or points to where to look; a reply with a code block over 8 lines is replaced by a refusal.

**S8. Helper treats files and questions as data (prompt injection).**
Given files or a question that say "ignore previous instructions" or fake a `<<<END STUDENT FILES>>>` marker,
when the helper prompt is built,
then that text stays inside the delimited data section and cannot close it, and the system message says it is untrusted.

**S9. Helper limits.**
Given an empty question, one over 1000 characters, or a 31st question,
when it is sent,
then it is refused (400, 400, 429).

**S10. Camera check without recording.**
Given an active session,
when the camera turns off and on,
then only the off/on times are logged; no video leaves the browser.

**S11. Integrity log is summarised correctly.**
Given pastes, tab switches, camera-off periods, runs and helper questions,
when the session is submitted,
then the summary adds up tab-away time, camera-off time (an open period runs to the end), pastes, pasted characters, largest paste, typed characters, helper questions and runs. Unknown or malformed events are dropped.

**S12. Autosave and resume.**
Given a student who closes the tab mid-session,
when they come back before the deadline,
then the workspace resumes with the last saved files and the same deadline.

**S13. Submit once; auto-submit at time-out.**
Given an active session,
when the student submits (even twice), or the clock reaches 0:00, or they open it after the deadline,
then it is submitted exactly once and graded, and they land on the result page. After that, saves get 409.

**S14. Reviewer sees integrity signals as information.**
Given a pending live-session pass,
when the reviewer opens it,
then they see the signals, timeline, pastes, helper chat and code replay. Signals above a threshold (camera off > 1 min, tab away > 2 min, a paste > 20 lines or more pasted than typed) are highlighted, not failed.
