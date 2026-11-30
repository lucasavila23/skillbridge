import type { Challenge, Submission } from "./types";
import type { ProfileFields } from "./db";
import { totalMax } from "./challenges";
import { canChoose, MAX_ATTEMPTS } from "./store";

export type ChallengeState =
  | "not-started"
  | "grading"
  | "unavailable"
  | "awaiting-review"
  | "passed"
  | "certified"
  | "failed"
  | "out-of-attempts";

export type ChallengeProgress = {
  challenge: Challenge;
  state: ChallengeState;
  attemptsUsed: number;
  best?: number; // best total rubric score over graded attempts
  max: number;
  latest?: Submission;
  /** The submission that earned the pass or certificate, if any. */
  winning?: Submission;
};

const total = (s: Submission) => s.assessment.scores?.reduce((n, x) => n + x.score, 0);

/** One row per challenge, derived only from the student's submissions (newest first or any order). */
export function progress(challenges: Challenge[], subs: Submission[]): ChallengeProgress[] {
  return challenges.map((challenge) => {
    const mine = subs
      .filter((s) => s.challengeId === challenge.id)
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    const max = totalMax(challenge);
    const scores = mine.map(total).filter((n): n is number => n !== undefined);
    const base = { challenge, attemptsUsed: mine.length, max, best: scores.length ? Math.max(...scores) : undefined, latest: mine[0] };
    if (!mine.length) return { ...base, state: "not-started" };

    const certified = mine.find((s) => s.certificate);
    if (certified) return { ...base, state: "certified", winning: certified };
    const approved = mine.find(canChoose) ?? mine.find((s) => s.review?.status === "approved");
    if (approved) return { ...base, state: "passed", winning: approved };

    const s = mine[0];
    if (s.assessment.status === "pending") return { ...base, state: "grading" };
    if (s.assessment.status === "unavailable") return { ...base, state: "unavailable" };
    if (s.assessment.decision === "pass" && s.review?.status === "pending") return { ...base, state: "awaiting-review" };
    return { ...base, state: mine.length >= MAX_ATTEMPTS ? "out-of-attempts" : "failed" };
  });
}

export function stats(rows: ChallengeProgress[]) {
  return {
    started: rows.filter((r) => r.state !== "not-started").length,
    passed: rows.filter((r) => r.state === "passed" || r.state === "certified").length,
    certified: rows.filter((r) => r.state === "certified").length,
    total: rows.length,
  };
}

// ---- editing ----
const LIMITS = { name: 100, headline: 120, location: 80, url: 200 };

/** Only http(s) links, so a profile can't carry javascript: or data: URLs. Empty is allowed. */
export function cleanUrl(raw: string, host?: string): string | null {
  const v = raw.trim();
  if (!v) return "";
  if (v.length > LIMITS.url) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (host && u.hostname !== host && !u.hostname.endsWith(`.${host}`)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

type Clean = { ok: true; name: string; fields: Omit<ProfileFields, "publicId"> } | { ok: false; error: string };

export function cleanProfile(input: Record<string, string>): Clean {
  const name = (input.name ?? "").trim();
  const headline = (input.headline ?? "").trim();
  const location = (input.location ?? "").trim();
  if (!name) return { ok: false, error: "Enter your name." };
  if (name.length > LIMITS.name) return { ok: false, error: "Your name is too long." };
  if (headline.length > LIMITS.headline) return { ok: false, error: `Keep the headline under ${LIMITS.headline} characters.` };
  if (location.length > LIMITS.location) return { ok: false, error: "The location is too long." };
  const github = cleanUrl(input.github ?? "", "github.com");
  if (github === null) return { ok: false, error: "The GitHub link must be a github.com address." };
  const linkedin = cleanUrl(input.linkedin ?? "", "linkedin.com");
  if (linkedin === null) return { ok: false, error: "The LinkedIn link must be a linkedin.com address." };
  const website = cleanUrl(input.website ?? "");
  if (website === null) return { ok: false, error: "The website must be an http(s) link." };
  return { ok: true, name, fields: { headline, location, github, linkedin, website, isPublic: input.isPublic === "on" } };
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";
