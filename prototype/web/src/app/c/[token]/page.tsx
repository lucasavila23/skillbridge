import { notFound } from "next/navigation";
import { getByCertToken } from "@/lib/store";
import { getChallenge } from "@/lib/challenges";
import { Badge, button, Card, ExampleLabel, RubricTable } from "@/components/ui";
import { CopyLink } from "@/components/forms";
import { accuracy } from "@/lib/accuracy";

// Public by link, not by search.
export const metadata = { robots: { index: false } };

const date = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default async function CertificatePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const s = await getByCertToken(token);
  const c = s && getChallenge(s.challengeId);
  if (!s?.certificate || !c || !s.review) notFound();

  return (
    <div className="space-y-6">
      <Card className="space-y-3 border-emerald-200">
        <Badge tone="indigo">SkillBridge certificate</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">{s.name}</h1>
        <p className="text-slate-700">
          passed <span className="font-medium">{c.title}</span> ({c.role}) on {date(s.certificate.issuedAt)}.
        </p>
        <ExampleLabel />
        <div className="flex flex-wrap gap-2">
          <a href={`/c/${token}/pdf`} target="_blank" rel="noopener" className={button}>Download PDF</a>
          <CopyLink path={`/c/${token}`} label="Copy link to share" />
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Rubric breakdown</h2>
        <RubricTable challenge={c} scores={s.assessment.scores} />
      </Card>

      <Card className="space-y-2">
        <h2 className="font-semibold">Feedback</h2>
        <p className="whitespace-pre-line text-slate-700">{s.review.feedbackFinal}</p>
      </Card>

      <Card className="space-y-2 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">How this was assessed</h2>
        <p>
          Graded by AI against the published rubric; pass/fail is computed by fixed rules from those scores, not by the AI.
          Approved by <span className="font-medium text-slate-900">{s.review.reviewerName}</span>, a SkillBridge team reviewer.
        </p>
        <p>{accuracy()?.text ?? "Grader accuracy check against human-labelled submissions: not yet run."}</p>
        <p>Certificate issued {date(s.certificate.issuedAt)} · challenge version {s.challengeVersion}</p>
      </Card>
    </div>
  );
}
