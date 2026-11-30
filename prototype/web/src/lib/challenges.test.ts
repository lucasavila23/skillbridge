import { describe, expect, it } from "vitest";
import { challenges, totalMax } from "./challenges";

describe("challenge files", () => {
  it("have unique ids", () => {
    expect(new Set(challenges.map((c) => c.id)).size).toBe(challenges.length);
  });
  it.each(challenges.map((c) => [c.id, c] as const))("%s has a consistent rubric", (_, c) => {
    expect(new Set(c.rubric.map((r) => r.id)).size).toBe(c.rubric.length);
    for (const r of c.rubric) expect(r.minScore).toBeLessThanOrEqual(r.maxScore);
    expect(c.rubric.some((r) => r.mustPass)).toBe(true);
    expect(c.passMark).toBeLessThanOrEqual(totalMax(c));
    expect(c.brief.length).toBeGreaterThan(0);
  });
});
