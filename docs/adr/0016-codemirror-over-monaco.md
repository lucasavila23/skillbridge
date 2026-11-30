# ADR 0016: CodeMirror 6 (`@uiw/react-codemirror`) as the session editor, not Monaco

- **Status:** Accepted
- **Date:** 2026-11-30 (dependency added in `4ce4d5c`; editor built in `67f5486`; PR #38 `c7a12c4`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

The live session ([ADR 0014](0014-live-session-server-owned-timer.md)) needs a multi-file code editor with syntax highlighting for Python and Markdown, read-only mode (camera off, submitting), and a way to tell typed input from pasted or dropped input for the integrity log ([ADR 0017](0017-integrity-log-not-video.md)). The app is Next.js 16 App Router: the workspace is a client component rendered from a server page. There is no recorded team discussion of the editor choice. The reasoning below is the build's engineering assessment.

## Decision

Use CodeMirror 6 through `@uiw/react-codemirror` 4.25.13, with `@codemirror/lang-python`, `@codemirror/lang-markdown` and `@codemirror/theme-one-dark`, all pinned to exact versions. Integrity capture uses CodeMirror's transaction annotations: `tr.isUserEvent("input.paste")` / `"input.drop"` log a paste with characters and lines, and other `input` events add to `typedChars`.

## Alternatives considered

All rationale here is *Rationale (engineering assessment)*. No benchmark was run and no bundle size was measured for this project.

- **Monaco (VS Code's editor).** Rejected:
  - *Bundle and loading:* Monaco is large and normally loads its workers and language services through bundler plugins or a CDN loader. That adds configuration we avoided elsewhere (see the Blob-URL worker in [ADR 0015](0015-pyodide-in-browser-python.md)). CodeMirror is modular: we ship only two language packages.
  - *SSR:* Monaco needs the DOM at load time. In the App Router it would have to be loaded with `ssr: false` dynamic imports. `@uiw/react-codemirror` mounts its view in an effect and renders as an ordinary client component.
  - *Mobile and touch:* CodeMirror 6 was designed with touch and mobile input in mind. Monaco does not officially support mobile browsers. This matters less than it seems, because the workspace asks for a window at least 1024 px wide.
  - *Paste detection:* both editors can detect pastes, but CodeMirror's `isUserEvent` gives typed vs. pasted vs. dropped per transaction without extra listeners.
  - *What Monaco would give us:* IntelliSense-style completion, which we do not want in an assessed session anyway, and a familiar VS Code feel.
- **Plain `<textarea>`.** Rejected: no highlighting, poor tab handling, and paste vs. typing would have to be reconstructed from raw DOM events.
- **Ace.** Not seriously evaluated. Older API, and no clear advantage over CodeMirror 6 for this scope.

## Consequences

Good:
- Small, explicit dependency set (4 packages, exact versions), no bundler config, works as a normal client component.
- Integrity capture is about 12 lines (`onUpdate`) built on the editor's own event model.

Bad / known limits:
- No autocomplete or language-server features. Students used to VS Code may find it bare. *(engineering assessment, not user-tested)*
- Only Python and Markdown get language modes. SQL and HTML files open without highlighting for their language.
- The paste/typed split relies on CodeMirror's user-event annotations. Input that bypasses them (extensions, automation, devtools) is not classified, which is one reason the log is a signal, not proof ([ADR 0017](0017-integrity-log-not-video.md)).
- The editor has no automated browser test.

## Implementation

- `package.json`: `@uiw/react-codemirror` 4.25.13, `@codemirror/lang-python` 6.2.1, `@codemirror/lang-markdown` 6.5.3, `@codemirror/theme-one-dark` 6.1.3.
- `src/components/session/Workspace.tsx:6-9` imports; `:205-218` `onUpdate` paste/typed capture; `:220` `extensions` memo; `:403-416` `<CodeMirror>` (read-only when the camera is off or while submitting, `:412`); `:274` minimum-width notice.
- `src/app/session/[id]/page.tsx:5,20` renders the workspace.
- Commits: `4ce4d5c`, `67f5486`; merged `a3459f1`, PR #38 (`c7a12c4`).

## Revisit when

- Students report the editor as a barrier, or challenges need SQL/HTML/JS highlighting (add the matching `@codemirror/lang-*` package first).
- We want completion or diagnostics in practice mode. Monaco or CodeMirror language-server integration could then be reconsidered.

## Amendment 2026-11-30: autocompletion off

CodeMirror's default `basicSetup` autocompletion is disabled (`basicSetup={{ autocompletion: false }}` in `src/components/session/Workspace.tsx`). While recording the backup demo, the completion popup took the Enter key, so typed newlines were silently lost and the code failed to run. In a timed assessment, a lost keystroke costs more than a missing suggestion. Checked in a browser: four typed lines with Enter, no Escape, all lines present and no popup.
