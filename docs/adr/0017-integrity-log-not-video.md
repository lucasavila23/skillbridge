# ADR 0017: An integrity log instead of video recording

- **Status:** Accepted (team decision, team build session, 2026-11-29)
- **Date:** 2026-11-30 (`4ce4d5c`, `67f5486`, reviewer view `bc57eaa`; PR #38 `c7a12c4`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

The live session exists to give the reviewer evidence of *how* the work was made ([ADR 0014](0014-live-session-server-owned-timer.md)). The obvious way to do that is proctoring: record the webcam (and maybe the screen) and let a reviewer watch it. Video of a person's face is personal data under the GDPR. Used to identify or monitor someone it can count as biometric data, which raises the bar for lawful basis, explicit consent, storage security, retention limits and data-subject requests. The team is a student pilot in Spain with no data-protection officer and a free-tier database.

The team explicitly chose a log over recording to avoid that legal risk. In a team build session on 2026-11-29, a team member said: "Yeah, I like your second idea, so that way we don't fall into any legal traps." The [AI usage log](../../evidence-log/ai-usage-log.md) records: "Team chose an integrity log over video recording for legal reasons."

## Decision

- **Camera is checked, not recorded.** Before starting, the student must get a working camera preview (`getUserMedia`, video only, no audio) and tick the consent box. During the session the preview is shown locally. If the track ends, an overlay blocks the editor, Run and the helper until the camera is back on. The clock keeps running. **No frame, video or audio is stored or sent.** Only the times the camera went off and on are logged.
- **Integrity events** captured in the browser and sent with autosave ([ADR 0019](0019-autosave-design.md)): `paste` (file, characters, lines; a drag-drop counts as a paste), `tab-hidden` / `tab-visible`, `camera-off` / `camera-on`, `run`. Typed characters are counted as `typedChars`.
- **Code snapshots** at most once per minute, only when files changed, capped at 200, for a code replay.
- **Server-side caps and cleaning:** unknown event types and malformed events are dropped; at most 200 events and 50,000 typed characters per save; at most 3,000 events per session.
- **Signals, not verdicts.** The reviewer sees a summary, a timeline, the paste list, the helper chat and the replay. Values above thresholds (camera off > 1 min, tab away > 2 min, a paste > 20 lines, or more pasted than typed) are highlighted. Nothing fails automatically.

## Alternatives considered

- **Record webcam video for review.** Rejected by the team for legal risk: biometric/video data, consent, retention and security duties the pilot cannot meet.
- **Screen recording.** Rejected for the same reasons, and it captures anything else on the student's screen.
- **Automated face detection or gaze tracking in the browser.** Rejected (Exclusions: "no face detection"). It is still biometric processing, error-prone, and would push us towards automated decisions about people.
- **No camera at all.** Not chosen. The camera-on requirement is a deterrent and matches what students expect from a proctored test. *(Rationale (engineering assessment) for why the check was kept at all)*
- **Auto-fail on signals.** Rejected. The signals are noisy and forgeable (below), and the team's rule is that no automated step decides about a person without review.

## Consequences

Good:
- No video, audio or biometric data is ever stored. Data held per session is code, counters, timestamps and the helper chat.
- The reviewer gets context that uploads never had (time, pastes, tab switches, replay) at almost no storage cost.

Bad / known limits:
- **Every signal is self-reported by the client and can be faked.** A modified browser or script can send any events, or none ([`specs/security.md`](../../specs/security.md), item 7). The log is a signal for the reviewer, not proof of authorship.
- "Camera on" only means a video track is live. It does not show that the student is present, alone, or not using a second device.
- A paste from the student's own earlier file looks the same as a paste from elsewhere. Pastes and drops are logged, but content is not.
- Caps can truncate. Events past 3,000 per session are dropped (Mongo `$push` with a positive `$slice` keeps the first entries). Snapshots stop at 200, more than a 90-minute session can produce at one per minute.
- Even without video, this is still processing of personal data (behaviour signals tied to an email). It needs a privacy notice and a retention rule, and neither is written yet. *(engineering assessment)*

## Implementation

- `src/components/session/CameraCheck.tsx:7` ("never recorded or uploaded"), `:15-26` preview, `:59` consent text, `:64` Start disabled until camera on and box ticked.
- `src/components/session/Workspace.tsx:129-144` tab events; `:146-170` camera on/off logging; `:205-218` paste vs. typed; `:257` `run`; `:436-441` camera-off overlay.
- `src/lib/session.ts:11-13` caps; `:35-44` `cleanEvents()`; `:46-71` `summarize()`; `:131-137` snapshot rule.
- `src/lib/db.ts:174-175` `MAX_EVENTS = 3000`, `MAX_SNAPSHOTS = 200`; `:190-203` capped `$push`.
- `src/lib/integrity.ts:4-12` thresholds and `noteworthy()` ("never a fail"); `src/components/IntegrityPanel.tsx`, `SnapshotReplay.tsx`.
- Tests: `src/lib/session.test.ts:9,31`; `src/lib/integrity.test.ts:12,23`.

## Revisit when

- Reviewers report that the signals do not help them judge authorship.
- A customer requires proctoring. That needs legal advice, a DPIA and explicit consent flows before any recording.
- The privacy notice and retention period for session data are written. Link them here.
