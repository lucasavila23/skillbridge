import { describe, expect, it } from "vitest";
import { clock, duration, noteworthy, oneLine, pct, spans } from "./integrity";
import type { IntegritySummary } from "./types";

const base: IntegritySummary = {
  minutes: 88, cameraOffMs: 0, tabHiddenCount: 0, tabHiddenMs: 0, pastes: 2, pastedChars: 300,
  largestPasteLines: 12, typedChars: 4000, helperQuestions: 3, runs: 9,
};
const min = (n: number) => n * 60_000;

describe("integrity helpers", () => {
  it("flags only what crosses a threshold", () => {
    expect(noteworthy(base)).toEqual({ camera: false, tab: false, pastes: false });
    expect(noteworthy({ ...base, cameraOffMs: 61_000, tabHiddenMs: min(3), largestPasteLines: 21 })).toEqual({ camera: true, tab: true, pastes: true });
    expect(noteworthy({ ...base, pastedChars: 5000 }).pastes).toBe(true);
  });
  it("formats durations, clocks and the queue line", () => {
    expect([duration(45_000), duration(min(3)), duration(min(65))]).toEqual(["45 s", "3 min", "1 h 5 min"]);
    expect(clock(min(7) + 5000, 0)).toBe("07:05");
    expect(oneLine(base)).toBe("88 min · 2 pastes · stayed on tab · camera on throughout");
    expect(oneLine({ ...base, pastes: 1, tabHiddenCount: 1, cameraOffMs: 90_000 })).toBe("88 min · 1 paste · left tab 1 time · camera off 2 min");
  });
  it("pairs off/on events into spans, clamped to the session", () => {
    const ev = [
      { t: min(50), type: "tab-hidden" as const },
      { t: min(10), type: "tab-hidden" as const }, { t: min(12), type: "tab-visible" as const },
      { t: min(-1), type: "camera-off" as const }, { t: min(1), type: "camera-on" as const },
    ];
    expect(spans(ev, "tab-hidden", "tab-visible", 0, min(60))).toEqual([{ from: min(10), to: min(12) }, { from: min(50), to: min(60) }]);
    expect(spans(ev, "camera-off", "camera-on", 0, min(60))).toEqual([{ from: 0, to: min(1) }]);
    expect([pct(min(30), 0, min(60)), pct(min(99), 0, min(60)), pct(5, 5, 5)]).toEqual([50, 100, 0]);
  });
});
