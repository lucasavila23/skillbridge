import type { Challenge, Score } from "@/lib/types";
import { EXAMPLE_LABEL, totalMax } from "@/lib/challenges";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-slate-200 bg-white p-6 ${className}`}>{children}</section>;
}

export function ExampleLabel() {
  return (
    <p className="inline-block rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
      {EXAMPLE_LABEL}
    </p>
  );
}

const tones = {
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  red: "bg-rose-50 text-rose-800 ring-rose-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  indigo: "bg-indigo-50 text-indigo-800 ring-indigo-200",
};

export function Badge({ tone, children }: { tone: keyof typeof tones; children: React.ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${tones[tone]}`}>{children}</span>;
}

export const button =
  "inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50";
export const buttonGhost =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50";
export const input =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100";

/** Rubric with optional scores: used on the challenge, result, reviewer and certificate pages. */
export function RubricTable({ challenge, scores }: { challenge: Challenge; scores?: Score[] }) {
  const byId = new Map(scores?.map((s) => [s.criterionId, s]));
  const total = scores?.reduce((n, s) => n + s.score, 0);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="py-2 pr-3">Criterion</th>
            <th className="py-2 pr-3 whitespace-nowrap">{scores ? "Score" : "Max"}</th>
            <th className="py-2 pr-3 whitespace-nowrap">Minimum</th>
          </tr>
        </thead>
        <tbody>
          {challenge.rubric.map((c) => {
            const s = byId.get(c.id);
            const below = s && c.mustPass && s.score < c.minScore;
            return (
              <tr key={c.id} className="border-b border-slate-100 align-top">
                <td className="py-3 pr-3">
                  <div className="font-medium">
                    {c.title} {c.mustPass && <Badge tone="indigo">must pass</Badge>}
                  </div>
                  <div className="text-slate-600">{c.description}</div>
                  {s && <div className="mt-1 text-slate-800">{s.reason}</div>}
                </td>
                <td className={`py-3 pr-3 font-mono ${below ? "text-rose-700" : ""}`}>
                  {s ? `${s.score}/${c.maxScore}` : c.maxScore}
                </td>
                <td className="py-3 pr-3 font-mono">{c.mustPass ? c.minScore : "—"}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td className="pt-3 font-medium">Total (pass mark {challenge.passMark})</td>
            <td className="pt-3 font-mono">{scores ? `${total}/${totalMax(challenge)}` : totalMax(challenge)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
