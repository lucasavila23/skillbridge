import Link from "next/link";
import { notFound } from "next/navigation";
import { getByResultToken, canChoose } from "@/lib/store";
import { getChallenge } from "@/lib/challenges";
import { chooseCertification, retryAssessment } from "@/app/actions";
import { Badge, Card, RubricTable, button, buttonGhost } from "@/components/ui";
import { CopyLink } from "@/components/forms";

export const metadata = { robots: { index: false } };

// Grading runs inside this page's server action; give the model call room on Vercel.
export const maxDuration = 60;

export default async function ResultPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const s = await getByResultToken(token);
  const c = s && getChallenge(s.challengeId);
  if (!s || !c) notFound();
  const a = s.assessment;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          <span>Private result. It is also saved in <Link href="/me" className="underline">your profile</Link>.</span>
          <CopyLink path={`/r/${token}`} label="Copy my result link" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{c.title}</h1>
        <p className="text-sm text-slate-600">Attempt {s.attempt} of 2 · submitted by {s.name}</p>
      </div>

      {a.status === "pending" && (
        <Card>
          <Badge tone="slate">Grading</Badge>
          <p className="mt-3 text-slate-700">Your submission is being graded. Refresh in a moment.</p>
        </Card>
      )}

      {a.status === "unavailable" && (
        <Card className="space-y-3">
          <Badge tone="amber">Grading unavailable</Badge>
          <p className="text-slate-700">
            The grader could not finish. This is not a fail, and retrying does not use up an attempt.
          </p>
          <form action={retryAssessment}>
            <input type="hidden" name="token" value={token} />
            <button className={button}>Retry grading</button>
          </form>
        </Card>
      )}

      {a.status === "done" && (
        <>
          <Card className="space-y-4">
            <div className="flex items-center gap-3">
              {a.decision === "pass" ? <Badge tone="green">Pass</Badge> : <Badge tone="red">Not passed</Badge>}
              <span className="text-sm text-slate-500">Graded by AI against the published rubric</span>
            </div>
            {a.provider === "demo" && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                Demo grader: no AI key is set, so these scores come from a simple heuristic, not an AI assessment.
              </p>
            )}
            <RubricTable challenge={c} scores={a.scores} />
            {s.review?.feedbackFinal && s.review.status !== "pending" ? (
              <div className="rounded-lg bg-emerald-50/60 p-4 text-sm text-slate-700 ring-1 ring-emerald-100">
                <div className="mb-1 font-medium text-slate-900">
                  Feedback from your reviewer{s.review.reviewerName ? `, ${s.review.reviewerName}` : ""}
                </div>
                <p className="whitespace-pre-line">{s.review.feedbackFinal}</p>
              </div>
            ) : (
              a.feedbackDraft && (
                <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
                  <div className="mb-1 font-medium text-slate-900">
                    Feedback (AI draft{a.decision === "pass" ? ", a reviewer will check it" : ""})
                  </div>
                  <p className="whitespace-pre-line">{a.feedbackDraft}</p>
                </div>
              )
            )}
          </Card>
          {a.decision === "fail" && (
            <Card className="text-slate-700">
              This attempt cannot be certified.{" "}
              {s.attempt < 2 ? (
                <Link href={`/challenges/${c.id}`} className="text-emerald-700 underline">You have one more attempt.</Link>
              ) : (
                "You have used both attempts."
              )}
            </Card>
          )}
          {a.decision === "pass" && <ReviewAndCertify token={token} s={s} />}
        </>
      )}
    </div>
  );
}

function ReviewAndCertify({ token, s }: { token: string; s: NonNullable<Awaited<ReturnType<typeof getByResultToken>>> }) {
  const r = s.review;
  if (!r || r.status === "pending")
    return (
      <Card>
        <Badge tone="slate">Awaiting review</Badge>
        <p className="mt-3 text-slate-700">A SkillBridge reviewer checks every pass before it can be certified. Come back to this link later.</p>
      </Card>
    );
  if (r.status === "rejected")
    return (
      <Card className="space-y-2">
        <Badge tone="red">Not approved by the reviewer</Badge>
        <p className="text-slate-700"><span className="font-medium">Reason:</span> {r.reason}</p>
      </Card>
    );
  if (s.certificate)
    return (
      <Card className="space-y-3">
        <Badge tone="green">Certified</Badge>
        <p className="text-slate-700">Your certificate is ready. Share this link with recruiters:</p>
        <div className="flex flex-wrap gap-3">
          <Link href={`/c/${s.certificate.token}`} className={button}>Open certificate</Link>
          <CopyLink path={`/c/${s.certificate.token}`} label="Copy certificate link" />
        </div>
      </Card>
    );
  if (s.certification?.choice === "decline")
    return <Card className="text-slate-700">You chose not to certify this result. It stays private.</Card>;
  if (!canChoose(s)) return null;
  return (
    <Card className="space-y-4">
      <Badge tone="green">Approved by {r.reviewerName}</Badge>
      <div>
        <h2 className="text-lg font-semibold">Certify this result for €15</h2>
        <p className="text-sm text-slate-600">
          You get a public certificate page with your rubric scores, the reviewer-checked feedback and the assessment method.
        </p>
      </div>
      <form action={chooseCertification} className="flex flex-wrap gap-3">
        <input type="hidden" name="token" value={token} />
        <Link href={`/r/${token}/checkout`} className={button}>Certify for €15</Link>
        <button name="choice" value="decline" className={buttonGhost}>No thanks</button>
      </form>
      <p className="text-xs text-slate-500">
        Pilot: payments are not live. If you choose to certify, no card is asked for and the certificate is issued free.
      </p>
    </Card>
  );
}
