# ADR 0008: Tailwind v4 with a single emerald accent, and accessibility basics in shared components

- **Status:** Accepted
- **Date:** 2026-11-29 (`6fb06fa`); single accent 2026-11-30 (`9c76912`)
- **Scope:** `prototype/web/`. Paths below are relative to it. Line numbers are as of the `final` commit (2026-11-30).

## Context

Tailwind is part of the stack **[Team decision 2026-11-12]** ([specs/tech-stack.md](../../specs/tech-stack.md)), and the design says "Keep; spend minimal time on polish" ([design](../superpowers/specs/2026-11-12-certification-feature-design.md)). The first landing redesign used purple gradients. On 2026-11-30 they were dropped for "ink buttons and one emerald accent across the app" (`9c76912`). The product shows many states (grading, unavailable, awaiting review, rejected, certified), and errors must reach people who use screen readers.

## Decision

**Styling**

- **Tailwind CSS 4.3.3**, CSS-first: `@import "tailwindcss"` and `@theme` in `src/app/globals.css:1–15`. There is no `tailwind.config.js`. It is wired into Turbopack through `@tailwindcss/turbopack` (`next.config.ts:18–25`).
- **One accent colour, emerald**, for brand, primary actions and focus. Neutral `slate` for everything else.
  - The brand mark in the header (`layout.tsx:27`).
  - The shared primary `button` (`emerald-600`, hover `emerald-700`) and `input` focus ring (`src/components/ui.tsx:28–33`).
- **Other hues carry meaning only.** They are used for status badges (`ui.tsx:16–22`: rose = rejected or failed, amber = warnings and the "example challenge" label, sky = awaiting review) and for error text. They are never decorative.
- **Shared class strings, not a component library.** `button`, `buttonGhost`, `input`, `Card` and `Badge` live in `ui.tsx` and are reused everywhere.
- **Geist and Geist Mono** through `next/font` (`layout.tsx:8–9`), self-hosted at build time.

**Accessibility basics**

- `<html lang="en">` (`layout.tsx:21`).
- Every form field sits inside a `<label>` (`forms.tsx`, e.g. lines 45, 90, 106–115).
- Hints are linked with `aria-describedby`, e.g. the password rule (`forms.tsx:124–126`).
- **Errors are announced.** Server-action errors render in `ErrorLine` with `role="alert"` (`forms.tsx:8–12`), and so do client-side file errors (`forms.tsx:73`) and workspace banners (`session/Workspace.tsx:369`, `484`).
- **Live regions** for console output and helper replies (`Workspace.tsx:423`; `HelperPanel.tsx:74`, `aria-live="polite"`).
- `role="timer"` on the countdown, ARIA tabs for the editor's files, `role="alertdialog"` on the camera prompt (`Workspace.tsx:293`, `332–337`, `437`).
- Decorative SVGs and backgrounds are `aria-hidden` (`page.tsx`). Score bars carry an `aria-label` with the numbers (`profile.tsx:101`).

## Alternatives considered

Rejection reasons below are Rationale (engineering assessment) unless a row says it is a team decision.

| Alternative | Why rejected |
|---|---|
| Component library (shadcn/ui, MUI, Chakra) | Adds dependencies and theme setup for about five shared elements; `ui.tsx` covers them in ~35 lines. |
| CSS Modules / hand-written CSS | Slower to iterate; the team chose Tailwind. |
| Tailwind v3 with `tailwind.config.js` | v4's CSS-first config needs less setup for a new project. |
| Multi-colour brand (the earlier purple gradients) | Dropped in `9c76912`. Engineering reading: with one accent, colour stays free to signal state. |

## Consequences

**Good**

- Consistent look with very little code. Changing the accent means editing a handful of class strings in `ui.tsx` and `layout.tsx`.
- Form errors and live-session events reach assistive technology without extra work per page.

**Bad / known limits**

- **No automated accessibility check** (no axe or Lighthouse CI), and no screen-reader test session was recorded.
- **Contrast is not verified** for every pair, for example `text-slate-500` on `slate-50` in the footer.
- **The accent is a utility class, not a theme token.** `emerald-*` is repeated across files instead of an `@theme` colour variable, so a rebrand means a search-and-replace.
- **Light theme only.** There is effectively no dark mode (one `dark:` class in the codebase).
- Focus styles mostly rely on browser defaults; only a few elements set `focus-visible` explicitly.

## Implementation

`src/app/globals.css`, `src/components/ui.tsx:16–33`, `src/components/forms.tsx`, `src/components/session/Workspace.tsx`, `src/app/layout.tsx`, `next.config.ts:18–25`. Commits `6fb06fa` (frontend), `5ee78c4` (form errors, 404), `b69b880` (landing redesign) and `9c76912` (single accent), 2026-11-29 to 2026-11-30.

## Revisit when

- Pilot users include people who rely on assistive technology, or before a public launch: run axe on every route and fix the contrast and focus gaps.
- A second brand colour is requested: first move the accent into an `@theme` token.
