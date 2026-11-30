import Link from "next/link";
import { notFound } from "next/navigation";
import { getChallenge } from "@/lib/challenges";
import { getStudent } from "@/lib/student-auth";
import { button, buttonGhost, Card, ExampleLabel, RubricTable } from "@/components/ui";
import { SubmitForm } from "@/components/forms";

// Grading runs inside this page's server action; give the model call room on Vercel.
export const maxDuration = 60;

export default async function ChallengePage({ params }: { params: Promise<{ id: string }> }) {
  const c = getChallenge((await params).id);
  if (!c) notFound();
  const student = await getStudent();
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {c.companyStyle} · {c.role} · {c.timeEstimate}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">{c.title}</h1>
        <ExampleLabel />
        <p className="text-sm text-slate-600">Certificate €15, charged only if you pass and a reviewer approves. Free to try.</p>
      </div>

      <Card className="space-y-3">
        <h2 className="font-semibold">The brief</h2>
        {c.brief.map((p, i) => <p key={i} className="text-slate-700">{p}</p>)}
        <h3 className="pt-2 font-semibold">What to submit</h3>
        <ul className="list-disc pl-5 text-slate-700">
          {c.deliverables.map((d) => <li key={d}>{d}</li>)}
        </ul>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Rubric and passing requirements</h2>
        <p className="text-sm text-slate-600">
          You pass if every <em>must pass</em> criterion reaches its minimum and the total reaches the pass mark. A pass is then checked by a SkillBridge reviewer before a certificate can be issued.
          Payment can never turn a fail into a pass.
        </p>
        <RubricTable challenge={c} />
      </Card>

      {student ? (
        <Card className="space-y-3">
          <h2 className="font-semibold">Submit your solution</h2>
          <SubmitForm challengeId={c.id} student={student} />
        </Card>
      ) : (
        <Card className="space-y-3">
          <h2 className="font-semibold">Sign in to start this challenge</h2>
          <p className="text-sm text-slate-600">Your result and certificate use the name and email you sign in with.</p>
          <div className="flex flex-wrap gap-3">
            <Link href={`/signup?next=/challenges/${c.id}`} className={button}>Create an account</Link>
            <Link href={`/login?next=/challenges/${c.id}`} className={buttonGhost}>Sign in</Link>
          </div>
        </Card>
      )}
    </div>
  );
}
