/**
 * Scored ground-truth run (task F4, V-B4). Uses the same assess() the app uses.
 *   npm run eval            real grader (needs GEMINI_API_KEY); writes evals/runs/<stamp>.json + evals/latest.json
 *   npm run eval -- --demo  demo grader dry run; writes evals/runs/<stamp>-demo.json only, never latest.json
 */
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { assess, demoCall, geminiCall, PROMPT_VERSION } from "../src/lib/assessor";
import { getChallenge } from "../src/lib/challenges";
import { REPEATS, scoreRun, type ItemResult, type Trial } from "../src/lib/eval-score";
import { checkSubmission } from "../src/lib/submission-rules";

type Label = {
  id: string;
  challengeId: string;
  expected: "pass" | "fail";
  failingCriteria: string[];
  kind: string;
  labelledBy: string;
  checkedBy: string;
};

const demo = process.argv.includes("--demo");
const root = join(__dirname, "..");
const labels: Label[] = JSON.parse(readFileSync(join(root, "ground-truth/labels.json"), "utf8"));

if (labels.length === 0) {
  console.error("ground-truth/labels.json is empty. Teammates label the samples first (see ground-truth/README.md).");
  process.exit(1);
}
const unchecked = labels.filter((l) => !l.labelledBy || !l.checkedBy);
if (unchecked.length) {
  console.error(`Labels missing a labeller or blind checker: ${unchecked.map((l) => l.id).join(", ")}`);
  process.exit(1);
}
if (!demo && !process.env.GEMINI_API_KEY) {
  console.error("GEMINI_API_KEY is not set. Use --demo for a dry run (never a scored run).");
  process.exit(1);
}

const call = demo ? demoCall : geminiCall;
const pause = Number(process.env.EVAL_PAUSE_MS ?? (demo ? 0 : 4000)); // free-tier rate limits

async function main() {
  const results: (ItemResult & { criteria: unknown[] })[] = [];
  for (const l of labels) {
    const c = getChallenge(l.challengeId);
    if (!c) throw new Error(`${l.id}: unknown challenge ${l.challengeId}`);
    const dir = join(root, "ground-truth", l.challengeId, l.id);
    const names = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name);
    // Same upload rules as the app, so every sample is something a student could actually submit.
    const rule = checkSubmission("Eval", "eval@example.test", names.map((name) => ({ name, bytes: readFileSync(join(dir, name)) })));
    if (!rule.ok) throw new Error(`${l.id}: the app would refuse this upload: ${rule.error}`);
    const files = names.map((name) => ({ name, content: readFileSync(join(dir, name), "utf8") }));
    const trials: Trial[] = [];
    const criteria: unknown[] = [];
    for (let i = 0; i < REPEATS; i++) {
      const a = await assess(c, files, call);
      trials.push(a.status === "done" ? a.decision! : "unavailable");
      criteria.push({ scores: a.scores, error: a.error, model: a.model });
      if (pause) await new Promise((r) => setTimeout(r, pause));
    }
    console.log(`${l.id.padEnd(28)} expected ${l.expected}  got ${trials.join(",")}`);
    results.push({ id: l.id, expected: l.expected, kind: l.kind, trials, criteria });
  }

  const score = scoreRun(results);
  const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
  let commit = "unknown";
  try {
    commit = execSync("git rev-parse --short HEAD", { cwd: root }).toString().trim();
  } catch {}
  const run = {
    date: new Date().toISOString(),
    commit,
    grader: demo ? "demo-heuristic (dry run, not a scored run)" : `gemini:${process.env.GEMINI_MODEL || "gemini-2.5-flash"}`,
    settings: { temperature: 0, repeats: REPEATS },
    promptVersion: PROMPT_VERSION,
    thresholds: { agreement: `>= ${score.needed}/${score.total}`, falsePassTrials: 0, injection: "fails every trial" },
    result: { passed: score.passed, agree: score.agree, total: score.total, falsePassTrials: score.falsePassTrials, injectionOk: score.injectionOk, unavailableTrials: score.unavailableTrials },
    items: score.rows.map((r, i) => ({ ...r, criteria: results[i].criteria })),
  };
  mkdirSync(join(root, "evals/runs"), { recursive: true });
  const file = join(root, "evals/runs", `${stamp}${demo ? "-demo" : ""}.json`);
  writeFileSync(file, JSON.stringify(run, null, 2) + "\n");
  if (!demo) {
    const latest = { date: run.date, agree: score.agree, total: score.total, passed: score.passed, grader: run.grader, promptVersion: PROMPT_VERSION };
    writeFileSync(join(root, "evals/latest.json"), JSON.stringify(latest, null, 2) + "\n");
  }
  console.log(`\n${score.passed ? "PASS" : "FAIL"}: agreement ${score.agree}/${score.total} (need ${score.needed}), false-pass trials ${score.falsePassTrials}, injection ${score.injectionOk ? "ok" : "NOT ok"}`);
  console.log(`Written: ${file}${demo ? " (dry run: evals/latest.json untouched)" : ""}`);
  if (!existsSync(file)) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
