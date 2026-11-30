import { sessions } from "./db";
import { getChallenge } from "./challenges";
import { assess } from "./assessor";
import * as store from "./store";
import { checkSubmission } from "./submission-rules";
import type { Challenge, Files, IntegritySummary, LiveSession, SessionEvent } from "./types";

export const SESSION_MINUTES = 90;
/** Saves arriving this long after the deadline still count (slow network at the buzzer). */
export const GRACE_MS = 30_000;
const SNAPSHOT_EVERY_MS = 60_000;
const MAX_EVENTS_PER_SAVE = 200;
const MAX_TYPED_PER_SAVE = 50_000;

// ponytail: starter file by challenge id; move to the challenge JSON when companies write challenges.
const MAIN_FILE: Record<string, string> = { "retention-sql": "query.sql", "signup-form": "index.html" };

export function starterFiles(c: Challenge): Files {
  const main = MAIN_FILE[c.id] ?? "main.py";
  return [
    { name: main, content: main.endsWith(".py") ? "# Write your solution here.\n" : "" },
    {
      name: "README.md",
      content: `# ${c.title}\n\n## How to run it\n\n\n## What I did and why\n\n\n## What I would do with more time\n`,
    },
  ];
}

const enc = new TextEncoder();
/** Same rules as an upload (README, ≤5 code files, ≤100 KB, allowed types). */
export function checkFiles(name: string, email: string, files: Files) {
  return checkSubmission(name, email, files.map((f) => ({ name: f.name, bytes: enc.encode(f.content) })));
}

const EVENT_TYPES = new Set(["paste", "tab-hidden", "tab-visible", "camera-off", "camera-on", "run"]);
export function cleanEvents(raw: unknown): SessionEvent[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_EVENTS_PER_SAVE).flatMap((e): SessionEvent[] => {
    if (!e || typeof e !== "object" || !EVENT_TYPES.has(e.type) || !Number.isFinite(e.t)) return [];
    if (e.type === "paste")
      return [{ t: e.t, type: "paste", file: String(e.file ?? "").slice(0, 60), chars: Math.max(0, Number(e.chars) | 0), lines: Math.max(0, Number(e.lines) | 0) }];
    return [{ t: e.t, type: e.type }];
  });
}

export function summarize(s: Pick<LiveSession, "startedAt" | "events" | "typedChars" | "chat">, end: number): IntegritySummary {
  const ev = [...s.events].sort((a, b) => a.t - b.t);
  const span = (off: SessionEvent["type"], on: SessionEvent["type"]) => {
    let ms = 0, count = 0, since: number | null = null;
    for (const e of ev) {
      if (e.type === off && since === null) { since = e.t; count++; }
      else if (e.type === on && since !== null) { ms += e.t - since; since = null; }
    }
    if (since !== null) ms += Math.max(0, end - since);
    return { ms, count };
  };
  const pastes = ev.filter((e): e is Extract<SessionEvent, { type: "paste" }> => e.type === "paste");
  const tab = span("tab-hidden", "tab-visible");
  return {
    minutes: Math.round((end - +new Date(s.startedAt)) / 60_000),
    cameraOffMs: span("camera-off", "camera-on").ms,
    tabHiddenCount: tab.count,
    tabHiddenMs: tab.ms,
    pastes: pastes.length,
    pastedChars: pastes.reduce((n, p) => n + p.chars, 0),
    largestPasteLines: Math.max(0, ...pastes.map((p) => p.lines)),
    typedChars: s.typedChars,
    helperQuestions: s.chat.filter((m) => m.role === "user").length,
    runs: ev.filter((e) => e.type === "run").length,
  };
}

export const expired = (s: LiveSession, now = Date.now()) => now > +new Date(s.deadline) + GRACE_MS;

/** Attempts used = graded submissions + an unfinished session. */
export async function attemptsUsed(email: string, challengeId: string) {
  const [subs, last] = await Promise.all([store.countAttempts(email, challengeId), (await sessions()).latest(email, challengeId)]);
  return subs + (last?.status === "active" ? 1 : 0);
}

type Start = { ok: true; id: string } | { ok: false; error: string };
/** Resumes the running session for this challenge, or starts a new one (which uses an attempt). */
export async function startOrResume(student: { name: string; email: string }, challengeId: string): Promise<Start> {
  const c = getChallenge(challengeId);
  if (!c) return { ok: false, error: "Unknown challenge." };
  const db = await sessions();
  const last = await db.latest(student.email, challengeId);
  if (last?.status === "active") {
    if (!expired(last)) return { ok: true, id: last.id };
    await finish(last); // ran out while away: it is submitted as it was, and counts as the attempt
  }
  if ((await store.countAttempts(student.email, challengeId)) >= store.MAX_ATTEMPTS)
    return { ok: false, error: "You have used both attempts for this challenge." };
  const now = new Date();
  const s: LiveSession = {
    id: store.newToken(),
    email: student.email,
    name: student.name,
    challengeId,
    startedAt: now,
    deadline: new Date(+now + SESSION_MINUTES * 60_000),
    status: "active",
    files: starterFiles(c),
    typedChars: 0,
    events: [],
    chat: [],
    snapshots: [],
  };
  await db.insert(s);
  return { ok: true, id: s.id };
}

/** The session if it belongs to this student; an expired one is submitted first. */
export async function loadOwned(id: string, email: string): Promise<LiveSession | null> {
  const s = await (await sessions()).get(id);
  if (!s || s.email !== email) return null;
  if (s.status === "active" && expired(s)) {
    await finish(s);
    return (await sessions()).get(id);
  }
  return s;
}

type SaveIn = { files: unknown; events: unknown; typedChars: unknown };
export async function save(s: LiveSession, body: SaveIn): Promise<{ ok: true } | { ok: false; error: string }> {
  const files = Array.isArray(body.files)
    ? body.files.map((f) => ({ name: String(f?.name ?? ""), content: String(f?.content ?? "") }))
    : [];
  const checked = checkFiles(s.name, s.email, files);
  if (!checked.ok) return { ok: false, error: checked.error };
  const last = s.snapshots.at(-1);
  const changed = JSON.stringify(last?.files) !== JSON.stringify(checked.files);
  const ok = await (await sessions()).save(s.id, {
    files: checked.files,
    events: cleanEvents(body.events),
    typedChars: Math.min(MAX_TYPED_PER_SAVE, Math.max(0, Number(body.typedChars) | 0)),
    snapshot: changed && (!last || Date.now() - last.t >= SNAPSHOT_EVERY_MS),
  });
  return ok ? { ok: true } : { ok: false, error: "This session is already submitted." };
}

/** Submits the saved files as a normal graded submission. Safe to call twice: only the first call submits. */
export async function finish(s: LiveSession): Promise<{ resultToken: string } | { error: string }> {
  const resultToken = store.newToken();
  if (!(await (await sessions()).markSubmitted(s.id, resultToken))) {
    const again = await (await sessions()).get(s.id);
    return again?.resultToken ? { resultToken: again.resultToken } : { error: "This session was already submitted." };
  }
  const end = Math.min(Date.now(), +new Date(s.deadline) + GRACE_MS);
  const sub = await store.createSubmission({
    challengeId: s.challengeId,
    name: s.name,
    email: s.email,
    files: s.files,
    resultToken,
    session: { id: s.id, summary: summarize(s, end) },
  });
  await store.saveAssessment(sub.id, await assess(getChallenge(s.challengeId)!, sub.files));
  return { resultToken };
}
