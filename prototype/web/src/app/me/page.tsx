import Link from "next/link";
import { redirect } from "next/navigation";
import { getStudent } from "@/lib/student-auth";
import { getChallenge } from "@/lib/challenges";
import { listByEmail, MAX_ATTEMPTS } from "@/lib/store";
import type { Submission } from "@/lib/types";
import { Badge, button, Card } from "@/components/ui";

export const metadata = { title: "My submissions · SkillBridge", robots: { index: false } };

function status(s: Submission): [string, "green" | "red" | "amber" | "slate" | "indigo"] {
  if (s.assessment.status === "pending") return ["Grading", "slate"];
  if (s.assessment.status === "unavailable") return ["Grading unavailable", "amber"];
  if (s.assessment.decision !== "pass") return ["Did not pass", "red"];
  if (s.certificate) return ["Certified", "green"];
  if (s.review?.status === "approved") return ["Approved", "green"];
  if (s.review?.status === "rejected") return ["Not approved", "red"];
  return ["Awaiting review", "indigo"];
}

export default async function MySubmissions() {
  const student = await getStudent();
  if (!student) redirect("/login?next=/me");
  const list = await listByEmail(student.email);
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">My submissions</h1>
        <p className="break-all text-sm text-slate-600">Signed in as {student.name} ({student.email})</p>
      </div>
      {list.length === 0 ? (
        <Card className="space-y-3">
          <p className="text-slate-600">You have not submitted anything yet.</p>
          <Link href="/challenges" className={button}>Browse challenges</Link>
        </Card>
      ) : (
        <ul className="space-y-3">
          {list.map((s) => {
            const [label, tone] = status(s);
            return (
              <li key={s.id}>
                <Link href={`/r/${s.resultToken}`} className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-emerald-300">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="font-medium">{getChallenge(s.challengeId)?.title ?? s.challengeId}</span>
                    <Badge tone={tone}>{label}</Badge>
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    Attempt {s.attempt} of {MAX_ATTEMPTS} · {new Date(s.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
