import type { Challenge, Score } from "./types";

/** V-B2: AI output is accepted only if it scores every criterion exactly once, in range. */
export function validateScores(c: Challenge, raw: unknown): Score[] | null {
  if (!Array.isArray(raw) || raw.length !== c.rubric.length) return null;
  const out: Score[] = [];
  for (const crit of c.rubric) {
    const matches = raw.filter((r) => r?.criterionId === crit.id);
    if (matches.length !== 1) return null;
    const { score, reason } = matches[0];
    if (!Number.isInteger(score) || score < 0 || score > crit.maxScore) return null;
    if (typeof reason !== "string" || !reason.trim()) return null;
    out.push({ criterionId: crit.id, score, reason: reason.trim() });
  }
  return out;
}

/** V-B1: code, not the model, decides. Must-pass criteria at their minimum and total at the pass mark. */
export function decide(c: Challenge, scores: Score[]): "pass" | "fail" {
  const byId = new Map(scores.map((s) => [s.criterionId, s.score]));
  const mustPassOk = c.rubric.every((r) => !r.mustPass || (byId.get(r.id) ?? 0) >= r.minScore);
  const total = scores.reduce((n, s) => n + s.score, 0);
  return mustPassOk && total >= c.passMark ? "pass" : "fail";
}
