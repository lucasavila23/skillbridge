import type { IntegritySummary, SessionEvent } from "./types";

/** When a signal is worth a second look. Information for the reviewer, never a fail. */
export const THRESHOLDS = { cameraOffMs: 60_000, tabAwayMs: 2 * 60_000, pasteLines: 20 };

export function noteworthy(s: IntegritySummary) {
  return {
    camera: s.cameraOffMs > THRESHOLDS.cameraOffMs,
    tab: s.tabHiddenMs > THRESHOLDS.tabAwayMs,
    pastes: s.largestPasteLines > THRESHOLDS.pasteLines || s.pastedChars > s.typedChars,
  };
}

/** "45 s", "3 min", "1 h 5 min". */
export function duration(ms: number) {
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec} s`;
  const min = Math.round(sec / 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`;
}

/** Clock since the session started: "07:05", "88:12". */
export function clock(t: number, start: number) {
  const sec = Math.max(0, Math.floor((t - start) / 1000));
  return `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Queue line, e.g. "88 min · 2 pastes · camera on throughout". */
export function oneLine(s: IntegritySummary) {
  return [
    `${s.minutes} min`,
    plural(s.pastes, "paste"),
    s.tabHiddenCount ? `left tab ${plural(s.tabHiddenCount, "time")}` : "stayed on tab",
    s.cameraOffMs ? `camera off ${duration(s.cameraOffMs)}` : "camera on throughout",
  ].join(" · ");
}

export type Span = { from: number; to: number };
/** Off→on periods (e.g. tab-hidden→tab-visible), clamped to [start, end]. One still open at the end runs to the end. */
export function spans(events: SessionEvent[], off: SessionEvent["type"], on: SessionEvent["type"], start: number, end: number): Span[] {
  const out: Span[] = [];
  let since: number | null = null;
  for (const e of [...events].sort((a, b) => a.t - b.t)) {
    if (e.type === off && since === null) since = e.t;
    else if (e.type === on && since !== null) {
      out.push({ from: since, to: e.t });
      since = null;
    }
  }
  if (since !== null) out.push({ from: since, to: end });
  return out
    .map((s) => ({ from: Math.max(start, s.from), to: Math.min(end, s.to) }))
    .filter((s) => s.to >= s.from && s.from < end);
}

/** Position on the timeline in percent, clamped to 0–100. */
export const pct = (t: number, start: number, end: number) =>
  end > start ? Math.min(100, Math.max(0, ((t - start) / (end - start)) * 100)) : 0;
