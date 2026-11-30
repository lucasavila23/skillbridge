import Link from "next/link";
import { notFound } from "next/navigation";
import { requireReviewer } from "@/lib/reviewer-auth";
import { getById } from "@/lib/store";
import { getChallenge } from "@/lib/challenges";
import { Card, RubricTable } from "@/components/ui";
import { ReviewForm } from "@/components/forms";
import { IntegrityPanel } from "@/components/IntegrityPanel";
import { sessions } from "@/lib/db";

export const metadata = { robots: { index: false } };

export default async function ReviewDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireReviewer();
  const s = await getById((await params).id);
  const c = s && getChallenge(s.challengeId);
  if (!s || !c || s.review?.status !== "pending") notFound();
  const live = s.session && (await (await sessions()).get(s.session.id));

  return (
    <div className="space-y-6">
      <Link href="/reviewer" className="text-sm text-emerald-700 underline">← Back to queue</Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{s.name}</h1>
        <p className="text-slate-600">{c.title} · attempt {s.attempt} · AI decision: pass</p>
      </div>

      {s.session && (live ? (
        <IntegrityPanel session={live} summary={s.session.summary} />
      ) : (
        <Card className="text-sm text-slate-600">Taken as a live session, but the session log could not be found.</Card>
      ))}

      <Card className="space-y-3">
        <h2 className="font-semibold">{s.session ? "Submitted files" : "Uploaded files (no live session)"}</h2>
        {s.files.map((f) => (
          <details key={f.name} className="rounded-lg border border-slate-200" open={f.name.toLowerCase() === "readme.md"}>
            <summary className="cursor-pointer px-3 py-2 font-mono text-sm">{f.name}</summary>
            <pre className="max-h-96 overflow-auto border-t border-slate-200 bg-slate-50 p-3 text-xs">{f.content}</pre>
          </details>
        ))}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">AI scores</h2>
        <RubricTable challenge={c} scores={s.assessment.scores} />
        <p className="text-xs text-slate-500">
          {s.assessment.provider} · {s.assessment.model} · prompt {s.assessment.promptVersion}
        </p>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Your decision</h2>
        <ReviewForm id={s.id} feedbackDraft={s.assessment.feedbackDraft ?? ""} />
      </Card>
    </div>
  );
}
