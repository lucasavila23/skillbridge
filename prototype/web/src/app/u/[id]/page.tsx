import Link from "next/link";
import { notFound } from "next/navigation";
import { users } from "@/lib/db";
import { challenges, getChallenge } from "@/lib/challenges";
import { listByEmail } from "@/lib/store";
import { Card } from "@/components/ui";
import { ProfileHeader, Stat } from "@/components/profile";

// Public by link only, like certificates.
export const metadata = { title: "Profile · SkillBridge", robots: { index: false } };

export default async function PublicProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = /^[\w-]{12}$/.test(id) ? await (await users()).findByPublicId(id) : null;
  if (!u?.isPublic) notFound();
  // Only issued certificates are shown: never failed attempts, files, scores in progress or the email.
  const certs = (await listByEmail(u.email))
    .filter((s) => s.certificate)
    .sort((a, b) => +new Date(b.certificate!.issuedAt) - +new Date(a.certificate!.issuedAt));
  return (
    <div className="space-y-8">
      <ProfileHeader person={u} />
      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <Stat value={certs.length} label={certs.length === 1 ? "Certified skill" : "Certified skills"} />
        <Stat value={challenges.length} label="Challenges on SkillBridge" />
      </div>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold tracking-tight">Certificates</h2>
        {certs.length === 0 ? (
          <Card><p className="text-sm text-slate-600">No certificates yet.</p></Card>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {certs.map((c) => {
              const ch = getChallenge(c.challengeId);
              return (
                <li key={c.id}>
                  <Link href={`/c/${c.certificate!.token}`} className="block space-y-1 rounded-xl border border-emerald-200 bg-white p-5 hover:border-emerald-400">
                    <div className="text-xs font-medium uppercase tracking-wide text-emerald-700">{ch?.role ?? "Certificate"}</div>
                    <div className="font-semibold">{ch?.title ?? c.challengeId}</div>
                    <div className="text-sm text-slate-500">
                      Issued {new Date(c.certificate!.issuedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · reviewed by a person · see the scores →
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <p className="text-xs text-slate-500">
        Each certificate links to its rubric scores and reviewer feedback. <Link href="/how-it-works" className="underline">How SkillBridge certifies</Link>
      </p>
    </div>
  );
}
