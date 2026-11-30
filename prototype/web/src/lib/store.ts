import { randomBytes } from "node:crypto";
import type { Score, Submission } from "./types";
import { getChallenge } from "./challenges";
import { PROMPT_VERSION } from "./assessor";
import { collection, type Doc } from "./db";

export const MAX_ATTEMPTS = 2;

// MongoDB when MONGODB_URI is set; otherwise an in-memory map with demo records (local only).
const col = () => collection(seed);

export const newToken = () => randomBytes(32).toString("base64url");

export const normaliseEmail = (e: string) => e.trim().toLowerCase();

export async function countAttempts(email: string, challengeId: string) {
  return (await col()).countDocuments({ email: normaliseEmail(email), challengeId });
}

export async function createSubmission(input: {
  challengeId: string;
  name: string;
  email: string;
  files: { name: string; content: string }[];
}): Promise<Submission> {
  const challenge = getChallenge(input.challengeId);
  if (!challenge) throw new Error("Unknown challenge");
  // ponytail: count-then-insert can race on two simultaneous submits; fine for a pilot.
  const attempts = await countAttempts(input.email, input.challengeId);
  if (attempts >= MAX_ATTEMPTS) throw new Error("ATTEMPT_LIMIT");
  const id = newToken().slice(0, 16);
  const s: Doc = {
    _id: id,
    id,
    resultToken: newToken(),
    challengeId: challenge.id,
    challengeVersion: challenge.version,
    name: input.name.trim(),
    email: normaliseEmail(input.email),
    files: input.files,
    attempt: attempts + 1,
    createdAt: new Date(),
    assessment: { status: "pending", promptVersion: PROMPT_VERSION },
  };
  await (await col()).insertOne(s);
  return s;
}

export async function getByResultToken(token: string) {
  return (await (await col()).findOne({ resultToken: token })) ?? undefined;
}

export async function getById(id: string) {
  return (await (await col()).findOne({ _id: id })) ?? undefined;
}

export async function getByCertToken(token: string) {
  return (await (await col()).findOne({ "certificate.token": token })) ?? undefined;
}

/** A student's own submissions, newest first. */
export async function listByEmail(email: string) {
  return (await (await col()).find({ email: normaliseEmail(email) })).reverse();
}

export async function listPendingReviews() {
  return (await col()).find({ "review.status": "pending" });
}

export async function countUnreadReviews(email: string) {
  return (await col()).countDocuments({ email: normaliseEmail(email), "review.unread": true });
}

export async function markReviewRead(email: string, id: string) {
  await (await col()).updateOne(
    { _id: id, email: normaliseEmail(email), "review.unread": true },
    { $set: { "review.unread": false } },
  );
}

/** V-C3: only a pending review of an AI pass can change (guard is in the atomic filter). */
export async function decideReview(
  id: string,
  d: { action: "approve" | "reject"; reviewerName: string; reason?: string; feedbackFinal: string },
) {
  if (d.action === "reject" && !d.reason?.trim()) throw new Error("REASON_REQUIRED");
  const review = {
    status: d.action === "approve" ? "approved" : "rejected",
    reviewerName: d.reviewerName.trim(),
    reason: d.reason?.trim() || undefined,
    feedbackFinal: d.feedbackFinal.trim(),
    reviewedAt: new Date(),
    unread: true,
  };
  const r = await (await col()).updateOne(
    { _id: id, "assessment.decision": "pass", "review.status": "pending" },
    { $set: { review } },
  );
  if (r.matchedCount === 0) throw new Error("NOT_REVIEWABLE");
}

export const canChoose = (s: Submission) =>
  s.assessment.decision === "pass" && s.review?.status === "approved" && !s.certification;

/** V-C1/V-C2: fake door, once, only for an approved pass; a double click matches nothing the second time. */
export async function chooseCertification(token: string, choice: "certify" | "decline") {
  const set: Record<string, unknown> = { certification: { choice, choseAt: new Date() }, "review.unread": false };
  if (choice === "certify") set.certificate = { token: newToken(), issuedAt: new Date() };
  const r = await (await col()).updateOne(
    {
      resultToken: token,
      "assessment.decision": "pass",
      "review.status": "approved",
      certification: { $exists: false },
    },
    { $set: set },
  );
  if (r.matchedCount === 0) throw new Error("NOT_ELIGIBLE");
}

/** Funnel for roadmap validation 3: share of approved passes that click "Certify for €15". */
export async function funnel() {
  const c = await col();
  const n = (f: Record<string, unknown>) => c.countDocuments(f);
  const [submitted, graded, passed, approved, rejected, certified, declined] = await Promise.all([
    n({}),
    n({ "assessment.status": "done" }),
    n({ "assessment.decision": "pass" }),
    n({ "review.status": "approved" }),
    n({ "review.status": "rejected" }),
    n({ "certification.choice": "certify" }),
    n({ "certification.choice": "decline" }),
  ]);
  return { submitted, graded, passed, approved, rejected, certified, declined };
}

/** Stores a grading result; an AI pass enters the review queue. Never touches a reviewed record. */
export async function saveAssessment(id: string, a: Submission["assessment"]) {
  const set: Record<string, unknown> = { assessment: a };
  if (a.decision === "pass") set.review = { status: "pending" };
  await (await col()).updateOne({ _id: id, review: { $exists: false } }, { $set: set });
}

// ---- demo seed: one record per page state, only outside production ----
function seed(): Doc[] {
  if (process.env.NODE_ENV === "production" && process.env.SEED_DEMO !== "1") return [];

  const scores = (vals: number[], ids: string[]): Score[] =>
    ids.map((id, i) => ({ criterionId: id, score: vals[i], reason: `Demo reason for ${id}.` }));
  const csvIds = ["correctness", "edge-cases", "code-quality", "explanation"];
  const feedback =
    "Demo feedback. Your parser handles quoted commas correctly and the duplicate-ID check is clear. The date check accepts 2024-02-30; validate the calendar date, not just the pattern.";
  const base = (id: string, over: Partial<Submission>): Doc => ({
    _id: id,
    id,
    resultToken: `demo-${id}`,
    challengeId: "csv-validator",
    challengeVersion: "1",
    name: "Demo Student",
    email: `${id}@example.test`,
    files: [
      { name: "README.md", content: "# Demo\nRun with `python validate.py customers.csv`." },
      { name: "validate.py", content: "import csv\n# demo file\n" },
    ],
    attempt: 1,
    createdAt: new Date("2026-11-29T10:00:00Z"),
    assessment: {
      status: "done",
      scores: scores([4, 3, 3, 3], csvIds),
      decision: "pass",
      feedbackDraft: feedback,
      provider: "demo",
      model: "demo",
      promptVersion: PROMPT_VERSION,
      assessedAt: new Date("2026-11-29T10:01:00Z"),
    },
    ...over,
  });
  const reviewed = { reviewerName: "Demo Reviewer", feedbackFinal: feedback, reviewedAt: new Date() };

  return [
    base("awaiting", { review: { status: "pending" } }),
    base("approved", { review: { status: "approved", ...reviewed } }),
    base("rejected", { review: { status: "rejected", ...reviewed, reason: "README does not explain the approach in the student's own words." } }),
    base("certified", {
      review: { status: "approved", ...reviewed },
      certification: { choice: "certify", choseAt: new Date() },
      certificate: { token: "demo-cert", issuedAt: new Date("2026-11-29T12:00:00Z") },
    }),
    base("failed", {
      assessment: { status: "done", scores: scores([2, 2, 3, 3], csvIds), decision: "fail", feedbackDraft: feedback, promptVersion: PROMPT_VERSION },
    }),
    base("unavailable", {
      assessment: { status: "unavailable", promptVersion: PROMPT_VERSION, error: "Model timeout (demo)" },
    }),
    base("pending", { assessment: { status: "pending", promptVersion: PROMPT_VERSION } }),
  ];
}
