import Link from "next/link";
import { requireReviewer } from "@/lib/reviewer-auth";
import { listPendingReviews } from "@/lib/store";
import { getChallenge } from "@/lib/challenges";
import { reviewerLogout } from "@/app/actions";
import { Badge, Card, buttonGhost } from "@/components/ui";
import { oneLine } from "@/lib/integrity";

export const metadata = { robots: { index: false } };

export default async function ReviewQueue() {
  await requireReviewer();
  const queue = await listPendingReviews();
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Review queue</h1>
        <div className="flex gap-3">
          <Link href="/reviewer/metrics" className={buttonGhost}>Metrics</Link>
          <form action={reviewerLogout}>
            <button className={buttonGhost}>Sign out</button>
          </form>
        </div>
      </div>
      {queue.length === 0 ? (
        <Card className="text-slate-600">No passes are waiting for review.</Card>
      ) : (
        <Card className="divide-y divide-slate-100 p-0">
          {queue.map((s) => (
            <Link key={s.id} href={`/reviewer/${s.id}`} className="flex justify-between px-6 py-4 hover:bg-slate-50">
              <span className="space-y-1">
                <span className="block">
                  <span className="font-medium">{s.name}</span>
                  <span className="text-slate-500"> · {getChallenge(s.challengeId)?.title}</span>{" "}
                  <Badge tone="slate">{s.session ? "Live session" : "Upload"}</Badge>
                </span>
                {s.session && <span className="block text-sm text-slate-500">{oneLine(s.session.summary)}</span>}
              </span>
              <span className="text-sm text-slate-500">{s.createdAt.toLocaleString("en-GB")}</span>
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
