import Link from "next/link";
import { redirect } from "next/navigation";
import { getStudent } from "@/lib/student-auth";
import { challenges, getChallenge } from "@/lib/challenges";
import { users } from "@/lib/db";
import { progress, stats } from "@/lib/profile";
import { canChoose, listByEmail, MAX_ATTEMPTS } from "@/lib/store";
import type { Submission } from "@/lib/types";
import { Badge, button, buttonGhost, Card } from "@/components/ui";
import { ProfileHeader, ProgressCard, Stat } from "@/components/profile";
import { RefreshPendingReview } from "@/components/review-updates";
import { markReviewRead } from "@/app/actions";

export const metadata = { title: "Your profile · SkillBridge", robots: { index: false } };

const date = (d: Date) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function status(s: Submission): [string, "green" | "red" | "amber" | "slate" | "indigo"] {
  if (s.assessment.status === "pending") return ["Grading", "slate"];
  if (s.assessment.status === "unavailable") return ["Grading unavailable", "amber"];
  if (s.assessment.decision !== "pass") return ["Did not pass", "red"];
  if (s.certificate) return ["Certified", "green"];
  if (s.review?.status === "approved") return ["Approved", "green"];
  if (s.review?.status === "rejected") return ["Not approved", "red"];
  return ["Awaiting review", "indigo"];
}

export default async function Profile({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const student = await getStudent();
  if (!student) redirect("/login?next=/me");
  const [list, user, { saved }] = await Promise.all([listByEmail(student.email), users().then((u) => u.findByEmail(student.email)), searchParams]);
  const rows = progress(challenges, list);
  const s = stats(rows);
  const certs = list.filter((x) => x.certificate).sort((a, b) => +new Date(b.certificate!.issuedAt) - +new Date(a.certificate!.issuedAt));
  const history = [...list].reverse();
  const notifications = list.filter((x) => x.review?.unread).sort((a, b) =>
    (b.review?.reviewedAt?.getTime() ?? 0) - (a.review?.reviewedAt?.getTime() ?? 0));
  const awaitingReview = list.some((x) => x.review?.status === "pending");
  const person = { ...user, name: user?.name ?? student.name };
  const complete = !!(user?.headline && (user.github || user.linkedin || user.website));

  return (
    <div className="space-y-8">
      {saved && (
        <p role="status" className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200">Profile saved.</p>
      )}

      <ProfileHeader person={person}>
        <Link href="/me/edit" className={buttonGhost}>Edit profile</Link>
        {user?.isPublic && user.publicId && <Link href={`/u/${user.publicId}`} className={button}>View public profile</Link>}
      </ProfileHeader>

      <section id="review-updates" aria-labelledby="review-heading" className="scroll-mt-24 space-y-3">
        <h2 id="review-heading" className="text-xl font-semibold tracking-tight">Review notifications</h2>
        {awaitingReview && <RefreshPendingReview />}
        {notifications.length === 0 ? (
          <p className="text-sm text-slate-600">
            {awaitingReview ? "We’ll post the engineer’s decision here when your review is complete." : "You have no unread review notifications."}
          </p>
        ) : (
          <ul className="space-y-3">
            {notifications.map((submission) => (
              <li key={submission.id}>
                <Card className="space-y-3">
                  <h3 className="font-semibold">{getChallenge(submission.challengeId)?.title ?? submission.challengeId}</h3>
                  <p className="text-sm text-slate-700">
                    {submission.review?.status === "approved"
                      ? `An engineer approved attempt ${submission.attempt}. Your certificate is free during the pilot.`
                      : `An engineer rejected attempt ${submission.attempt}. Open your result for their reason and feedback.`}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    {canChoose(submission) && <Link href={`/r/${submission.resultToken}/checkout`} className={button}>Certify for €15</Link>}
                    <Link href={`/r/${submission.resultToken}`} className={buttonGhost}>View feedback</Link>
                    <form action={markReviewRead}>
                      <input type="hidden" name="id" value={submission.id} />
                      <button className="text-sm text-slate-600 underline">Mark as read</button>
                    </form>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!complete && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-700">Add a headline and a GitHub or LinkedIn link so companies can see who is behind the certificates.</p>
          <Link href="/me/edit" className={button}>Complete profile</Link>
        </Card>
      )}

      <div className="grid grid-cols-3 gap-3">
        <Stat value={`${s.started}/${s.total}`} label="Challenges started" />
        <Stat value={s.passed} label="Passed" />
        <Stat value={s.certified} label={s.certified === 1 ? "Certificate" : "Certificates"} />
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">Your progress</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((p) => <ProgressCard key={p.challenge.id} p={p} />)}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">Certificates</h2>
        {certs.length === 0 ? (
          <Card><p className="text-sm text-slate-600">No certificates yet. Pass a challenge and get it approved by a reviewer to earn one.</p></Card>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {certs.map((c) => (
              <li key={c.id}>
                <Link href={`/c/${c.certificate!.token}`} className="block rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 hover:border-emerald-400">
                  <div className="text-xs font-medium uppercase tracking-wide text-emerald-700">Certificate · {date(c.certificate!.issuedAt)}</div>
                  <div className="font-semibold">{getChallenge(c.challengeId)?.title ?? c.challengeId}</div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">Submission history</h2>
        {history.length === 0 ? (
          <Card className="space-y-3">
            <p className="text-slate-600">You have not submitted anything yet.</p>
            <Link href="/challenges" className={button}>Browse challenges</Link>
          </Card>
        ) : (
          <ul className="space-y-3">
            {history.map((x) => {
              const [label, tone] = status(x);
              return (
                <li key={x.id}>
                  <Link href={`/r/${x.resultToken}`} className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-emerald-300">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <span className="font-medium">{getChallenge(x.challengeId)?.title ?? x.challengeId}</span>
                      <Badge tone={tone}>{label}</Badge>
                    </div>
                    <div className="mt-1 text-sm text-slate-500">Attempt {x.attempt} of {MAX_ATTEMPTS} · {date(x.createdAt)}</div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="break-all text-xs text-slate-500">Signed in as {student.email}. Only you see this page.</p>
    </div>
  );
}
