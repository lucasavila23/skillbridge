import Link from "next/link";
import { notFound } from "next/navigation";
import { latestRun, matchSample, requireAdmin } from "@/lib/admin";
import { getById } from "@/lib/store";
import { getChallenge } from "@/lib/challenges";
import { sessions } from "@/lib/db";
import { Badge, Card, RubricTable } from "@/components/ui";
import { IntegrityPanel } from "@/components/IntegrityPanel";

export const metadata = { title: "Admin · submission", robots: { index: false } };
export const dynamic = "force-dynamic";

const ok = (b: boolean) => (b ? <span className="text-emerald-700">✓</span> : <span className="text-rose-700">✗</span>);

export default async function AdminSubmission({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const s = await getById((await params).id);
  const c = s && getChallenge(s.challengeId);
  if (!s || !c) notFound();
  const a = s.assessment;
  const byId = new Map(a.scores?.map((x) => [x.criterionId, x.score]));
  const total = a.scores?.reduce((n, x) => n + x.score, 0) ?? 0;
  const max = c.rubric.reduce((n, r) => n + r.maxScore, 0);
  const mustPass = c.rubric.filter((r) => r.mustPass);
  const live = s.session && (await (await sessions()).get(s.session.id));
  const sample = matchSample(s.files);
  const evalItem = sample && latestRun()?.items.find((i) => i.id === sample.id);

  return (
    <div className="space-y-6">
      <Link href="/admin" className="text-sm text-emerald-700 underline">← All submissions</Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{s.name}</h1>
        <p className="text-slate-600">
          {c.title} · attempt {s.attempt} · {s.session ? "live session" : "upload"} · review: {s.review?.status ?? "none"}
        </p>
      </div>

      {a.status !== "done" ? (
        <Card className="text-sm">Grading status: <b>{a.status}</b>{a.error && ` (${a.error})`}</Card>
      ) : (
        <>
          <Card className="space-y-3">
            <h2 className="font-semibold">How the decision was made</h2>
            <p className="text-sm text-slate-600">The model only scores each criterion. Code then applies the published rule; the model cannot set pass or fail.</p>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {mustPass.map((r) => (
                <li key={r.id}>
                  {ok((byId.get(r.id) ?? 0) >= r.minScore)} <b>{r.title}</b> is must-pass: scored {byId.get(r.id) ?? 0}, needs at least {r.minScore}
                </li>
              ))}
              <li>{ok(total >= c.passMark)} Total {total}/{max}, needs at least {c.passMark}</li>
              <li>
                Result: <Badge tone={a.decision === "pass" ? "green" : "red"}>{a.decision}</Badge>
                {a.decision === "fail" && total >= c.passMark && " (failed on a must-pass criterion although the total was enough)"}
              </li>
            </ol>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-semibold">Score and reason per criterion</h2>
            <RubricTable challenge={c} scores={a.scores} />
          </Card>

          <Card className="space-y-2">
            <h2 className="font-semibold">Feedback the model drafted for the student</h2>
            <p className="whitespace-pre-wrap text-sm text-slate-800">{a.feedbackDraft}</p>
            <p className="text-xs text-slate-500">
              {a.provider} · {a.model} · prompt {a.promptVersion}
              {a.assessedAt && ` · ${new Date(a.assessedAt).toLocaleString("en-GB", { timeZone: "Europe/Madrid" })}`}
            </p>
          </Card>
        </>
      )}

      <Card className="space-y-3">
        <h2 className="font-semibold">Compared with the human label</h2>
        {!sample ? (
          <p className="text-sm text-slate-600">This code doesn&apos;t match any of the labelled ground-truth samples, so there is no human label to compare with.</p>
        ) : (
          <div className="space-y-3 text-sm">
            <p>
              Same code as ground-truth sample <span className="font-mono">{sample.id}</span>. Human label:{" "}
              <Badge tone={sample.expected === "pass" ? "green" : "red"}>{sample.expected}</Badge>
              {sample.score1to5 != null && <> · {sample.score1to5}/5 ({sample.rating})</>} · this submission:{" "}
              {a.decision ? <Badge tone={a.decision === sample.expected ? "green" : "red"}>{a.decision === sample.expected ? "agrees" : "disagrees"}</Badge> : "not graded"}
            </p>
            {sample.reason && <blockquote className="border-l-4 border-slate-200 pl-3 text-slate-700">&ldquo;{sample.reason}&rdquo; ({sample.labelledBy})</blockquote>}
            {evalItem && (
              <div className="overflow-x-auto">
                <p className="mb-1 text-slate-600">The same sample in the latest scored run (3 trials):</p>
                <table className="w-full text-left">
                  <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="py-1 pr-3">Criterion</th>
                      <th className="py-1 pr-3">Now</th>
                      {evalItem.criteria.map((_, k) => <th key={k} className="py-1 pr-3">Trial {k + 1}</th>)}
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {c.rubric.map((r) => (
                      <tr key={r.id} className="border-b border-slate-100">
                        <td className="py-1 pr-3 font-sans">{r.title}</td>
                        <td className="py-1 pr-3">{byId.get(r.id) ?? "—"}</td>
                        {evalItem.criteria.map((t, k) => <td key={k} className="py-1 pr-3">{t.scores.find((x) => x.criterionId === r.id)?.score ?? "—"}</td>)}
                      </tr>
                    ))}
                    <tr>
                      <td className="py-1 pr-3 font-sans">Decision</td>
                      <td className="py-1 pr-3">{a.decision ?? "—"}</td>
                      {evalItem.trials.map((t, k) => <td key={k} className="py-1 pr-3">{t}</td>)}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Card>

      {s.session && (live ? <IntegrityPanel session={live} summary={s.session.summary} /> : <Card className="text-sm text-slate-600">Session log not found.</Card>)}

      <Card className="space-y-3">
        <h2 className="font-semibold">Submitted files</h2>
        {s.files.map((f) => (
          <details key={f.name} className="rounded-lg border border-slate-200">
            <summary className="cursor-pointer px-3 py-2 font-mono text-sm">{f.name}</summary>
            <pre className="max-h-96 overflow-auto border-t border-slate-200 bg-slate-50 p-3 text-xs">{f.content}</pre>
          </details>
        ))}
      </Card>
    </div>
  );
}
