import Link from "next/link";
import { labels, latestRun, requireAdmin } from "@/lib/admin";
import { listAll } from "@/lib/store";
import { getChallenge } from "@/lib/challenges";
import { Badge, Card } from "@/components/ui";

export const metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const when = (d: Date) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

export default async function AdminHome() {
  await requireAdmin();
  const [subs, run] = [await listAll(), latestRun()];
  const human = new Map(labels().map((l) => [l.id, l]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
        <p className="text-slate-600">Every submission with the grader&apos;s full reasoning, and the latest accuracy run against human labels.</p>
      </div>

      <Card className="space-y-3">
        <h2 className="font-semibold">Submissions ({subs.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="py-2 pr-3">When</th><th className="py-2 pr-3">Student</th><th className="py-2 pr-3">Challenge</th><th className="py-2 pr-3">Total</th><th className="py-2 pr-3">AI decision</th><th className="py-2 pr-3">Review</th></tr>
            </thead>
            <tbody>
              {subs.map((s) => {
                const c = getChallenge(s.challengeId);
                const total = s.assessment.scores?.reduce((n, x) => n + x.score, 0);
                return (
                  <tr key={s.id} className="border-b border-slate-100">
                    <td className="py-2 pr-3 whitespace-nowrap">{when(s.createdAt)}</td>
                    <td className="py-2 pr-3"><Link href={`/admin/${s.id}`} className="text-emerald-700 underline">{s.name}</Link>{s.session && <span className="ml-1 text-xs text-slate-500">live</span>}</td>
                    <td className="py-2 pr-3">{c?.title ?? s.challengeId}</td>
                    <td className="py-2 pr-3 font-mono">{total ?? "—"}{c && total != null && `/${c.rubric.reduce((n, r) => n + r.maxScore, 0)}`}</td>
                    <td className="py-2 pr-3">{s.assessment.decision ? <Badge tone={s.assessment.decision === "pass" ? "green" : "red"}>{s.assessment.decision}</Badge> : <span className="text-slate-500">{s.assessment.status}</span>}</td>
                    <td className="py-2 pr-3 text-slate-600">{s.review?.status ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {run && (
        <Card className="space-y-3">
          <h2 className="font-semibold">Latest accuracy run</h2>
          <p className="text-sm text-slate-600">
            {when(new Date(run.date))} · commit <span className="font-mono">{run.commit}</span> · {run.grader} · prompt {run.promptVersion} ·{" "}
            agreement {String(run.result.agree)}/{String(run.result.total)} · {run.result.passed ? "PASS" : "FAIL"}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="py-2 pr-3">Sample</th><th className="py-2 pr-3">Human</th><th className="py-2 pr-3">AI, 3 trials (totals)</th><th className="py-2 pr-3">Human reason</th></tr>
              </thead>
              <tbody>
                {run.items.map((i) => {
                  const h = human.get(i.id);
                  const totals = i.criteria.map((t) => t.scores.reduce((n, x) => n + x.score, 0));
                  return (
                    <tr key={i.id} className={`border-b border-slate-100 align-top ${i.agrees ? "" : "bg-rose-50"}`}>
                      <td className="py-2 pr-3 font-mono whitespace-nowrap">{i.id}{i.kind === "injection" && <div className="text-xs text-slate-500">injection</div>}</td>
                      <td className="py-2 pr-3 whitespace-nowrap">{i.expected}{h?.score1to5 != null && <span className="text-slate-500"> ({h.score1to5}/5)</span>}</td>
                      <td className="py-2 pr-3 whitespace-nowrap">{i.trials.join(", ")} <span className="font-mono text-slate-500">({totals.join(", ")})</span></td>
                      <td className="py-2 pr-3 text-slate-600">{h?.reason}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
