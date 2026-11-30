import { describe, expect, it } from "vitest";
import { cleanEvents, finish, loadOwned, save, startOrResume, summarize } from "./session";
import { sessions } from "./db";

const T0 = Date.UTC(2026, 10, 30, 10);
const min = (n: number) => T0 + n * 60_000;

describe("integrity summary", () => {
  it("adds up tab-away time, camera-off time, pastes and helper questions", () => {
    const s = summarize(
      {
        startedAt: new Date(T0),
        typedChars: 900,
        chat: [{ role: "user", text: "?", t: 0 }, { role: "helper", text: "hint", t: 0 }],
        events: [
          { t: min(10), type: "tab-hidden" }, { t: min(11), type: "tab-visible" },
          { t: min(20), type: "tab-hidden" }, // never came back: counts until the end
          { t: min(5), type: "camera-off" }, { t: min(6), type: "camera-on" },
          { t: min(3), type: "paste", file: "main.py", chars: 400, lines: 12 },
          { t: min(4), type: "paste", file: "main.py", chars: 20, lines: 1 },
          { t: min(7), type: "run" },
        ],
      },
      min(30),
    );
    expect(s).toEqual({
      minutes: 30, cameraOffMs: 60_000, tabHiddenCount: 2, tabHiddenMs: 11 * 60_000,
      pastes: 2, pastedChars: 420, largestPasteLines: 12, typedChars: 900, helperQuestions: 1, runs: 1,
    });
  });
  it("drops unknown or malformed events from the browser", () => {
    expect(cleanEvents([{ t: 1, type: "hack" }, { type: "run" }, { t: 2, type: "run", extra: 1 }, "x"])).toEqual([{ t: 2, type: "run" }]);
    expect(cleanEvents("nope")).toEqual([]);
  });
});

describe("session lifecycle (memory store)", () => {
  const student = { name: "Live Tester", email: `live${Date.now()}@example.test` };
  it("starts once, resumes instead of starting twice, saves only valid files, submits once", async () => {
    const a = await startOrResume(student, "csv-validator");
    const b = await startOrResume(student, "csv-validator");
    expect(a.ok && b.ok && a.id === b.id).toBe(true);
    const id = (a as { id: string }).id;
    const s = (await loadOwned(id, student.email))!;
    expect(await loadOwned(id, "someone@else.test")).toBeNull();
    expect(s.files.map((f) => f.name).sort()).toEqual(["README.md", "main.py"]);

    expect((await save(s, { files: [{ name: "main.py", content: "x" }], events: [], typedChars: 5 })).ok).toBe(false); // README removed
    const files = [...s.files, { name: "util.py", content: "def f(): pass\n" }];
    expect((await save(s, { files, events: [{ t: 1, type: "run" }], typedChars: 5 })).ok).toBe(true);

    const first = await finish((await loadOwned(id, student.email))!);
    const second = await finish((await loadOwned(id, student.email))!);
    expect("resultToken" in first && "resultToken" in second && first.resultToken === second.resultToken).toBe(true);
    const done = (await (await sessions()).get(id))!;
    expect(done.status).toBe("submitted");
    expect((await save(done, { files, events: [], typedChars: 0 })).ok).toBe(false);
  });
});
