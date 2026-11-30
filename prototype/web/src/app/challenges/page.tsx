import Link from "next/link";
import { challenges } from "@/lib/challenges";
import { Card, ExampleLabel } from "@/components/ui";

export const metadata = { title: "Choose a challenge" };

export default function ChallengesPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Choose a challenge</h1>
        <p className="max-w-2xl text-slate-600">
          Each challenge is a short task with a published rubric. Read the rubric, build your solution, and submit your
          code with a README.
        </p>
        <p className="text-sm text-slate-500">
          Certificate €15, charged only if you pass and a reviewer approves.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {challenges.map((c) => (
          <Link key={c.id} href={`/challenges/${c.id}`} className="group">
            <Card className="h-full space-y-3 transition group-hover:border-emerald-300 group-hover:shadow-sm">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {c.role} · {c.timeEstimate}
              </div>
              <h2 className="text-lg font-semibold group-hover:text-emerald-700">{c.title}</h2>
              <p className="text-sm text-slate-600">{c.summary}</p>
              <ExampleLabel />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
