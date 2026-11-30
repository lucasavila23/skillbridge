import { describe, expect, it } from "vitest";
import * as store from "./store";
import { PROMPT_VERSION } from "./assessor";

const pass = { status: "done" as const, decision: "pass" as const, scores: [], feedbackDraft: "f", promptVersion: PROMPT_VERSION };
const fail = { ...pass, decision: "fail" as const };
const files = [{ name: "README.md", content: "x" }];
let n = 0;
const make = () => store.createSubmission({ challengeId: "csv-validator", name: "T", email: `t${n++}@x.test`, files });
const review = { reviewerName: "R", feedbackFinal: "edited" };

describe("V-A1/V-A3: submissions and attempts", () => {
  it("stores a submission and finds it by its private token", async () => {
    const s = await make();
    expect((await store.getByResultToken(s.resultToken))?.id).toBe(s.id);
    expect(s.resultToken.length).toBeGreaterThanOrEqual(43);
  });
  it("refuses a third attempt, ignoring email case and spaces", async () => {
    const input = { challengeId: "csv-validator", name: "T", files };
    await store.createSubmission({ ...input, email: "same@x.test" });
    await store.createSubmission({ ...input, email: " SAME@x.test" });
    await expect(store.createSubmission({ ...input, email: "Same@X.test " })).rejects.toThrow("ATTEMPT_LIMIT");
  });
});

describe("V-C3: only an AI pass can be reviewed", () => {
  it("a fail never enters review and cannot be approved", async () => {
    const s = await make();
    await store.saveAssessment(s.id, fail);
    await expect(store.decideReview(s.id, { action: "approve", ...review })).rejects.toThrow("NOT_REVIEWABLE");
  });
  it("a decided review cannot be changed", async () => {
    const s = await make();
    await store.saveAssessment(s.id, pass);
    await store.decideReview(s.id, { action: "reject", reason: "no", ...review });
    await expect(store.decideReview(s.id, { action: "approve", ...review })).rejects.toThrow("NOT_REVIEWABLE");
  });
  it("rejecting needs a reason", async () => {
    const s = await make();
    await store.saveAssessment(s.id, pass);
    await expect(store.decideReview(s.id, { action: "reject", ...review })).rejects.toThrow("REASON_REQUIRED");
  });
  it("re-grading cannot overwrite a reviewed record", async () => {
    const s = await make();
    await store.saveAssessment(s.id, pass);
    await store.decideReview(s.id, { action: "approve", ...review });
    await store.saveAssessment(s.id, fail);
    expect((await store.getById(s.id))?.assessment.decision).toBe("pass");
  });
});

describe("student review notifications", () => {
  it.each(["approve", "reject"] as const)("posts one private notification when the engineer chooses %s", async (action) => {
    const s = await make();
    const other = await make();
    await store.saveAssessment(s.id, pass);
    expect(await store.countUnreadReviews(s.email)).toBe(0);

    await store.decideReview(s.id, { action, reason: "Review complete", ...review });
    await expect(store.decideReview(s.id, { action, reason: "Second decision", ...review })).rejects.toThrow("NOT_REVIEWABLE");
    expect(await store.countUnreadReviews(s.email)).toBe(1);
    expect(await store.countUnreadReviews(other.email)).toBe(0);

    await store.markReviewRead(other.email, s.id);
    expect(await store.countUnreadReviews(s.email)).toBe(1);
    await store.markReviewRead(s.email.toUpperCase(), s.id);
    await store.markReviewRead(s.email, s.id);
    expect(await store.countUnreadReviews(s.email)).toBe(0);
    expect((await store.getById(s.id))?.review?.feedbackFinal).toBe(review.feedbackFinal);
  });
});

describe("V-C1/V-C2: fake door", () => {
  it("refuses before approval, certifies once after, and a second click does nothing", async () => {
    const s = await make();
    await store.saveAssessment(s.id, pass);
    await expect(store.chooseCertification(s.resultToken, "certify")).rejects.toThrow("NOT_ELIGIBLE");
    await store.decideReview(s.id, { action: "approve", ...review });
    await store.chooseCertification(s.resultToken, "certify");
    expect(await store.countUnreadReviews(s.email)).toBe(0);
    const token = (await store.getById(s.id))?.certificate?.token;
    expect(token).toBeTruthy();
    await expect(store.chooseCertification(s.resultToken, "certify")).rejects.toThrow("NOT_ELIGIBLE");
    expect((await store.getById(s.id))?.certificate?.token).toBe(token);
    expect((await store.getByCertToken(token!))?.id).toBe(s.id);
  });
  it("a rejected pass can never be certified", async () => {
    const s = await make();
    await store.saveAssessment(s.id, pass);
    await store.decideReview(s.id, { action: "reject", reason: "copied", ...review });
    await expect(store.chooseCertification(s.resultToken, "certify")).rejects.toThrow("NOT_ELIGIBLE");
  });
  it("declining records the choice and issues nothing", async () => {
    const s = await make();
    await store.saveAssessment(s.id, pass);
    await store.decideReview(s.id, { action: "approve", ...review });
    await store.chooseCertification(s.resultToken, "decline");
    expect(await store.countUnreadReviews(s.email)).toBe(0);
    const after = await store.getById(s.id);
    expect(after?.certification?.choice).toBe("decline");
    expect(after?.certificate).toBeUndefined();
  });
});
