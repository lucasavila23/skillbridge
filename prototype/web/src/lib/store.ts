import { randomBytes } from "node:crypto";
import type { Score, Submission } from "./types";
import { getChallenge } from "./challenges";

import { PROMPT_VERSION } from "./assessor";
export const MAX_ATTEMPTS = 2;

// ponytail: in-memory store so the frontend runs before MongoDB exists (tasks B3/D3).
// Same function signatures as the Mongo repo will have; data resets on restart.
const db = globalThis as unknown as { __submissions?: Map<string, Submission> };
const subs = (db.__submissions ??= seed());

export const newToken = () => randomBytes(32).toString("base64url");

export const normaliseEmail = (e: string) => e.trim().toLowerCase();

const all = () => [...subs.values()];

export async function countAttempts(email: string, challengeId: string) {
  const e = normaliseEmail(email);
  return all().filter((s) => s.email === e && s.challengeId === challengeId).length;
}

export async function createSubmission(input: {
  challengeId: string;
  name: string;
  email: string;
  files: { name: string; content: string }[];
}): Promise<Submission> {
  const challenge = getChallenge(input.challengeId);
  if (!challenge) throw new Error("Unknown challenge");
  const attempts = await countAttempts(input.email, input.challengeId);
  if (attempts >= MAX_ATTEMPTS) throw new Error("ATTEMPT_LIMIT");
  const s: Submission = {
    id: newToken().slice(0, 12),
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
  subs.set(s.id, s);
  return s;
}

export async function getByResultToken(token: string) {
  return all().find((s) => s.resultToken === token);
}

export async function getById(id: string) {
  return subs.get(id);
}

export async function getByCertToken(token: string) {
  return all().find((s) => s.certificate?.token === token);
}

export async function listPendingReviews() {
  return all()
    .filter((s) => s.review?.status === "pending")
    .sort((a, b) => +a.createdAt - +b.createdAt);
}

/** V-C3: only a pending review of an AI pass can change. */
export async function decideReview(
  id: string,
  d: { action: "approve" | "reject"; reviewerName: string; reason?: string; feedbackFinal: string },
) {
  const s = subs.get(id);
  if (!s || s.assessment.decision !== "pass" || s.review?.status !== "pending")
    throw new Error("NOT_REVIEWABLE");
  if (d.action === "reject" && !d.reason?.trim()) throw new Error("REASON_REQUIRED");
  s.review = {
    status: d.action === "approve" ? "approved" : "rejected",
    reviewerName: d.reviewerName.trim(),
    reason: d.reason?.trim() || undefined,
    feedbackFinal: d.feedbackFinal.trim(),
    reviewedAt: new Date(),
  };
}

export const canChoose = (s: Submission) =>
  s.assessment.decision === "pass" && s.review?.status === "approved" && !s.certification;

/** V-C1/V-C2: fake door, only once, only for an approved pass. */
export async function chooseCertification(token: string, choice: "certify" | "decline") {
  const s = await getByResultToken(token);
  if (!s || !canChoose(s)) throw new Error("NOT_ELIGIBLE");
  s.certification = { choice, choseAt: new Date() };
  if (choice === "certify") s.certificate = { token: newToken(), issuedAt: new Date() };
}

/** Stores a grading result; an AI pass enters the review queue. */
export async function saveAssessment(id: string, a: Submission["assessment"]) {
  const s = subs.get(id);
  if (!s) return;
  s.assessment = a;
  if (a.decision === "pass") s.review = { status: "pending" };
}

// ---- demo seed: one record per page state, only outside production ----
function seed(): Map<string, Submission> {
  const m = new Map<string, Submission>();
  if (process.env.NODE_ENV === "production" && process.env.SEED_DEMO !== "1") return m;

  const scores = (vals: number[], ids: string[]): Score[] =>
    ids.map((id, i) => ({ criterionId: id, score: vals[i], reason: `Demo reason for ${id}.` }));
  const csvIds = ["correctness", "edge-cases", "code-quality", "explanation"];
  const feedback =
    "Demo feedback. Your parser handles quoted commas correctly and the duplicate-ID check is clear. The date check accepts 2024-02-30; validate the calendar date, not just the pattern.";
  const base = (id: string, over: Partial<Submission>): Submission => ({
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

  [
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
  ].forEach((s) => m.set(s.id, s));
  return m;
}
