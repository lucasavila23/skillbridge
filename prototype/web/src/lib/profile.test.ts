import { describe, expect, it } from "vitest";
import { cleanProfile, cleanUrl, progress, stats } from "./profile";
import { challenges } from "./challenges";
import type { Submission } from "./types";

const c = challenges[0];
let n = 0;
const sub = (over: Partial<Submission> & { scores?: number[] }): Submission => ({
  id: `s${++n}`, resultToken: `r${n}`, challengeId: c.id, challengeVersion: c.version, name: "A", email: "a@x.test", files: [], attempt: 1,
  createdAt: new Date(2026, 0, n),
  ...over,
  assessment: over.assessment ?? {
    status: "done", promptVersion: "p", decision: "fail",
    scores: (over.scores ?? [1, 1, 1, 1]).map((score, i) => ({ criterionId: c.rubric[i]?.id ?? `c${i}`, score, reason: "" })),
  },
});
const row = (subs: Submission[]) => progress([c], subs)[0];

describe("profile progress", () => {
  it("not started without submissions", () => expect(row([]).state).toBe("not-started"));
  it("failed with one attempt, out of attempts with two; best score kept", () => {
    expect(row([sub({ scores: [1, 1, 1, 1] })]).state).toBe("failed");
    const r = row([sub({ scores: [2, 2, 2, 2] }), sub({ scores: [1, 1, 1, 1] })]);
    expect(r.state).toBe("out-of-attempts");
    expect(r.best).toBe(8);
  });
  it("an approved pass wins over a later failed attempt, and a certificate wins over that", () => {
    const pass = sub({ review: { status: "approved" } });
    expect(row([pass, sub({})]).state).toBe("passed");
    const cert = sub({ certificate: { token: "t", issuedAt: new Date() } });
    expect(row([pass, cert]).state).toBe("certified");
    expect(stats(progress([c], [cert]))).toMatchObject({ started: 1, passed: 1, certified: 1 });
  });
  it("AI pass waiting for a person shows awaiting review", () => {
    const s = sub({ review: { status: "pending" } });
    s.assessment.decision = "pass";
    expect(row([s]).state).toBe("awaiting-review");
  });
  it("keeps an eligible pass accessible after certification is declined on another attempt", () => {
    const assessment = { status: "done", decision: "pass", promptVersion: "p" } as const;
    const eligible = sub({ assessment, review: { status: "approved" } });
    const declined = sub({ assessment, review: { status: "approved" }, certification: { choice: "decline", choseAt: new Date() } });
    expect(row([eligible, declined]).winning?.id).toBe(eligible.id);
  });
});

describe("profile editing", () => {
  it("only accepts http(s) links on the right site", () => {
    expect(cleanUrl("github.com/ana", "github.com")).toBe("https://github.com/ana");
    expect(cleanUrl("javascript:alert(1)")).toBeNull();
    expect(cleanUrl("https://evil.test/github.com", "github.com")).toBeNull();
    expect(cleanUrl("https://notgithub.com/x", "github.com")).toBeNull();
    expect(cleanUrl("")).toBe("");
  });
  it("requires a name and reads the public checkbox", () => {
    expect(cleanProfile({ name: " " }).ok).toBe(false);
    const r = cleanProfile({ name: "Ana", linkedin: "linkedin.com/in/ana", isPublic: "on" });
    expect(r.ok && r.fields).toMatchObject({ linkedin: "https://linkedin.com/in/ana", isPublic: true });
  });
});
