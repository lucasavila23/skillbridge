import Link from "next/link";
import { requireReviewer } from "@/lib/reviewer-auth";
import { funnel } from "@/lib/store";
import { Card } from "@/components/ui";

export const metadata = { robots: { index: false } };

const pct = (a: number, b: number) => (b === 0 ? "—" : `${Math.round((100 * a) / b)}%`);

export default async function Metrics() {
  await requireReviewer();
  const f = await funnel();
  const chosen = f.certified + f.declined;
  const target = f.approved > 0 && f.certified / f.approved >= 0.3 && f.certified >= 2;
  const rows: [string, number, string][] = [
    ["Submitted", f.submitted, ""],
    ["Graded", f.graded, pct(f.graded, f.submitted)],
    ["AI pass", f.passed, pct(f.passed, f.graded)],
    ["Approved by reviewer", f.approved, pct(f.approved, f.passed)],
    ["Rejected by reviewer", f.rejected, pct(f.rejected, f.passed)],
    ['Clicked "Certify for €15"', f.certified, pct(f.certified, f.approved)],
    ['Clicked "No thanks"', f.declined, pct(f.declined, f.approved)],
  ];
  return (
    <div className="space-y-6">
      <Link href="/reviewer" className="text-sm text-emerald-700 underline">← Back to queue</Link>
      <h1 className="text-2xl font-semibold tracking-tight">Pilot metrics</h1>
      <Card className="p-0">
        <table className="w-full text-sm">
          <tbody>
            {rows.map(([label, n, p]) => (
              <tr key={label} className="border-b border-slate-100 last:border-0">
                <td className="px-6 py-3">{label}</td>
                <td className="px-6 py-3 text-right font-mono">{n}</td>
                <td className="px-6 py-3 text-right font-mono text-slate-500">{p}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card className="space-y-1 text-sm">
        <h2 className="font-semibold">Roadmap validation 3: willingness to pay</h2>
        <p className="text-slate-600">
          Target: at least 30% of approved passes, and at least 2 students, click &quot;Certify for €15&quot;.
          {" "}{f.approved - chosen} approved student(s) have not chosen yet.
        </p>
        <p className={target ? "font-medium text-emerald-700" : "font-medium text-slate-700"}>
          {target ? "Met" : "Not met yet"}: {f.certified} of {f.approved} approved ({pct(f.certified, f.approved)}).
        </p>
        <p className="text-xs text-slate-500">Counts include demo records when the in-memory store is used.</p>
      </Card>
    </div>
  );
}
