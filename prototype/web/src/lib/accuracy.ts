import latest from "../../evals/latest.json";

type Latest = { date: string | null; agree?: number; total?: number; passed?: boolean; grader?: string };

/** Newest scored run, written by `npm run eval` (never by a demo run). Null until one exists. */
export function accuracy() {
  const l = latest as Latest;
  if (!l.date || l.agree == null || !l.total) return null;
  const date = new Date(l.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return { text: `The grader agreed with human labels on ${l.agree} of ${l.total} test submissions (${date}).`, passed: !!l.passed };
}
