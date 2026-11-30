import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getChallenge } from "@/lib/challenges";
import { getStudent } from "@/lib/student-auth";
import { attemptsUsed, SESSION_MINUTES } from "@/lib/session";
import { MAX_ATTEMPTS } from "@/lib/store";
import { Card } from "@/components/ui";
import { CameraCheck } from "@/components/session/CameraCheck";

export const metadata = { title: "Before you start · SkillBridge", robots: { index: false } };

const RULES = [
  `You get ${SESSION_MINUTES} minutes in one sitting. Leaving or refreshing the page does not pause the clock; your work is saved every few seconds. When time runs out, what you have is submitted.`,
  "Your camera must stay on for the whole session. Nothing is recorded or uploaded: we only log when it turns on or off.",
  "Switching tabs or windows and every paste (which file, how much) are logged for the reviewer. Nothing fails you automatically.",
  "The AI helper in the session gives hints and explanations, not answers.",
  `Starting uses one of your ${MAX_ATTEMPTS} attempts for this challenge.`,
];

export default async function LivePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = getChallenge(id);
  if (!c) notFound();
  const student = await getStudent();
  if (!student) redirect(`/login?next=/challenges/${c.id}/live`);
  const used = await attemptsUsed(student.email, c.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <Link href={`/challenges/${c.id}`} className="text-sm text-slate-500 hover:text-slate-800">← {c.title}</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Before you start</h1>
        <p className="text-slate-600">Live coding session · {SESSION_MINUTES} minutes · attempts used {used} of {MAX_ATTEMPTS}</p>
      </div>

      <Card className="space-y-3">
        <h2 className="font-semibold">How the session works</h2>
        <ol className="space-y-3 text-sm text-slate-700">
          {RULES.map((r, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">{i + 1}</span>
              <span>{r}</span>
            </li>
          ))}
        </ol>
        <p className="text-sm text-slate-500">You need a laptop or desktop screen. Python files run in your browser.</p>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-semibold">Camera check</h2>
        <CameraCheck challengeId={c.id} />
      </Card>
    </div>
  );
}
