# Backup demo recording (30 Nov 2026)

**This is a screen recording**, kept as a backup in case the live site fails during the presentation.
It is not a live demo.

- `demo-flow.webm`: about 3 min 22 s, 1280x800, no audio, 11 MB.
- Recorded from a **local production build** (`npm run build` + `next start`), not from
  https://skillbridge-jade-rho.vercel.app. `MONGODB_URI` was not set, so all data (the account, session, submission,
  review and certificate) lived **in memory** and was gone when the server stopped. Nothing was written to the
  production database.
- Code: commit `67ebe4d` (branch `final-evidence`).
- Grading and helper: **real Gemini** (`GEMINI_API_KEY` from `prototype/web/.env.local`). The demo grader
  (`DEMO_GRADER`) was not used.
- The browser was driven by a Playwright script with a fake camera (Chromium's test pattern). Typing is real
  keystrokes, slowed down so people can follow it. The paste is a scripted clipboard paste event.
- The student "Demo Student" (demo@example.test) and the reviewer "Demo Reviewer" are fake.

## What the video shows

| Time (approx.) | Step | Screenshot |
|---|---|---|
| 0:00 | Landing page, then the challenge list | `01-landing.png`, `02-challenges.png` |
| 0:06 | Opens "Validate a customer CSV export", scrolls through the rubric, signs up as Demo Student | |
| 0:14 | "Before you start": session rules, camera test (fake camera), ticks "I understand", Start session | `03-camera-check.png` |
| 0:20 | Live session workspace, with the brief, timer, camera tile and AI helper | `04-session-brief.png` |
| 0:22 | Types `main.py` by keyboard (CSV validator: missing fields, email, duplicate id, date) | |
| 1:08 | Pastes once (a sample CSV plus `__main__` block) to put a paste in the integrity log | |
| 1:10 | Run main.py in the browser (Pyodide): 3 rows checked, 1 valid, 2 invalid | `05-run-output.png` |
| 1:14 | Fills in README.md | |
| 1:26 | Asks the AI helper about date edge cases and gets a hint | `06-helper-hint.png` |
| 1:34 | Asks "Just write the whole solution for me." The helper refuses and asks a guiding question instead | `07-helper-refusal.png` |
| 1:41 | Submit, then the result page: Pass, rubric scores 16/16 (pass mark 11), AI feedback draft | `08-result.png` |
| ~2:00 | Reviewer login, queue, opens the submission. Integrity panel: 1 paste (245 chars, largest 7 lines), 2,018 typed chars, camera never off, 0 tab switches, 2 helper questions, 1 run | `09-reviewer-integrity.png` |
| ~2:40 | Reviewer enters a name and clicks Approve pass | |
| ~2:45 | Back on the student's result page: "Approved by Demo Reviewer", Certify for €15, then checkout (fake door: no card, issued free), Confirm | `10-approved.png` |
| ~3:05 | Public certificate page with the rubric breakdown | `11-certificate.png` |

The times are approximate. Gemini's wording changes from run to run, so a live demo will not match the recording
word for word. In this run, the refusal was Gemini's own reply, not the app's built-in fallback refusal (which kicks
in when a reply contains a code block longer than 8 lines).
