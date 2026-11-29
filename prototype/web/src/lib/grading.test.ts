import { describe, expect, it } from "vitest";
import { decide, validateScores } from "./rubric";
import { assess, type CallModel } from "./assessor";
import { checkSubmission } from "./submission-rules";
import { getChallenge } from "./challenges";

const c = getChallenge("csv-validator")!;
const ids = c.rubric.map((r) => r.id); // correctness(must,3) edge-cases code-quality explanation(must,2), pass 11
const sc = (vals: number[]) => ids.map((id, i) => ({ criterionId: id, score: vals[i], reason: "r" }));
const reply = (obj: unknown): CallModel => async () => ({ text: JSON.stringify(obj), provider: "test", model: "test" });
const files = [{ name: "README.md", content: "x" }];

describe("V-B1: code decides pass/fail", () => {
  it("passes when must-pass minimums and the pass mark are met", () => expect(decide(c, sc([3, 3, 3, 2]))).toBe("pass"));
  it("fails a high total that misses a must-pass criterion", () => expect(decide(c, sc([2, 4, 4, 4]))).toBe("fail"));
  it("fails below the pass mark", () => expect(decide(c, sc([3, 2, 2, 2]))).toBe("fail"));
});

describe("V-B2: invalid AI output is rejected", () => {
  it("accepts a complete, in-range set", () => expect(validateScores(c, sc([1, 2, 3, 4]))).not.toBeNull());
  it.each([
    ["missing criterion", sc([1, 2, 3, 4]).slice(0, 3)],
    ["duplicate criterion", [...sc([1, 2, 3]).slice(0, 3), { criterionId: ids[0], score: 1, reason: "r" }]],
    ["unknown id", [...sc([1, 2, 3]).slice(0, 3), { criterionId: "bogus", score: 1, reason: "r" }]],
    ["above max", sc([5, 2, 3, 4])],
    ["non-integer", sc([1.5, 2, 3, 4])],
    ["empty reason", sc([1, 2, 3, 4]).map((s) => ({ ...s, reason: " " }))],
    ["not an array", { a: 1 }],
  ])("%s → null", (_n, raw) => expect(validateScores(c, raw)).toBeNull());
  it("malformed JSON → unavailable", async () => {
    const bad: CallModel = async () => ({ text: "not json", provider: "t", model: "t" });
    expect((await assess(c, files, bad)).status).toBe("unavailable");
  });
  it("model claiming pass with failing scores → fail (the model never decides)", async () => {
    const a = await assess(c, files, reply({ scores: sc([1, 1, 1, 1]), feedback: "f", decision: "pass" }));
    expect(a.decision).toBe("fail");
  });
});

describe("V-B3: grader errors never pass", () => {
  it("thrown error → unavailable", async () => {
    const boom: CallModel = async () => { throw new Error("timeout"); };
    const a = await assess(c, files, boom);
    expect(a.status).toBe("unavailable");
    expect(a.decision).toBeUndefined();
  });
  it("no grader configured → unavailable", async () => expect((await assess(c, files, null)).status).toBe("unavailable"));
});

describe("V-A2: upload rules", () => {
  const f = (name: string, text = "ok") => ({ name, bytes: new TextEncoder().encode(text) });
  it("accepts README + code", () => expect(checkSubmission("A", "a@b.co", [f("README.md"), f("a.py")]).ok).toBe(true));
  it.each([
    ["no README", [f("a.py")]],
    ["two READMEs", [f("README.md"), f("readme.md")]],
    ["too many files", [f("README.md"), ...[1, 2, 3, 4, 5, 6].map((i) => f(`f${i}.py`))]],
    ["too big", [f("README.md", "x".repeat(100_001))]],
    ["bad extension", [f("README.md"), f("a.exe")]],
    ["binary renamed", [f("README.md"), { name: "a.py", bytes: new Uint8Array([0xff, 0xfe, 0x00]) }]],
  ])("%s → rejected", (_n, files) => expect(checkSubmission("A", "a@b.co", files).ok).toBe(false));
  it("missing name or email → rejected", () => {
    expect(checkSubmission("", "a@b.co", [f("README.md")]).ok).toBe(false);
    expect(checkSubmission("A", "nope", [f("README.md")]).ok).toBe(false);
  });
});
