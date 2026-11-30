import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { getStudent } from "./student-auth";
import type { Files, Score } from "./types";

/** Admins are listed in ADMIN_EMAILS (comma-separated), so no address lives in the code. */
export function isAdminEmail(email: string | undefined, list = process.env.ADMIN_EMAILS ?? "") {
  if (!email) return false;
  const admins = list.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return admins.includes(email.trim().toLowerCase());
}

export async function isAdmin() {
  return isAdminEmail((await getStudent())?.email);
}

/** Admin pages answer 404 to everyone else, so their existence is not advertised. */
export async function requireAdmin() {
  if (!(await isAdmin())) notFound();
}

// ---- ground truth: labels, sample files and the newest scored run, read from the repo ----
const root = process.cwd();

export type Label = {
  id: string;
  challengeId: string;
  expected: "pass" | "fail";
  kind: string;
  labelledBy: string;
  checkedBy: string;
  score1to5?: number;
  rating?: string;
  reason?: string;
};
export type RunItem = { id: string; expected: string; kind: string; trials: string[]; criteria: { scores: Score[] }[]; agrees: boolean };
export type Run = { date: string; commit: string; grader: string; promptVersion: string; thresholds: Record<string, unknown>; result: Record<string, unknown>; items: RunItem[] };

export function labels(): Label[] {
  return JSON.parse(readFileSync(join(root, "ground-truth/labels.json"), "utf8"));
}

/** Newest scored run (file names are timestamps, so the last one sorted is the newest). */
export function latestRun(): Run | null {
  const dir = join(root, "evals/runs");
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  return files.length ? JSON.parse(readFileSync(join(dir, files.at(-1)!), "utf8")) : null;
}

// Whitespace at line ends and blank lines at the end don't change the code.
const norm = (s: string) => s.replace(/\r\n/g, "\n").split("\n").map((l) => l.trimEnd()).join("\n").trim();
const isCode = (name: string) => name.toLowerCase() !== "readme.md";

/**
 * The labelled sample whose code files all appear in the submission (names may differ, e.g. a live session's main.py).
 * Samples can share code (csv-s04 and csv-s06 differ only in the README), so a matching README wins the tie.
 */
export function matchSample(files: Files, all: Label[] = labels(), read = sampleFiles): Label | null {
  const submitted = new Set(files.filter((f) => isCode(f.name)).map((f) => norm(f.content)));
  const readme = norm(files.find((f) => !isCode(f.name))?.content ?? "");
  const hits = all.flatMap((l) => {
    const sample = read(l);
    const code = sample.filter((f) => isCode(f.name));
    if (!code.length || !code.every((f) => submitted.has(norm(f.content)))) return [];
    return [{ l, sameReadme: norm(sample.find((f) => !isCode(f.name))?.content ?? "") === readme }];
  });
  return (hits.find((h) => h.sameReadme) ?? hits[0])?.l ?? null;
}

function sampleFiles(l: Label): Files {
  const dir = join(root, "ground-truth", l.challengeId, l.id);
  try {
    return readdirSync(dir).map((name) => ({ name, content: readFileSync(join(dir, name), "utf8") }));
  } catch {
    return [];
  }
}
