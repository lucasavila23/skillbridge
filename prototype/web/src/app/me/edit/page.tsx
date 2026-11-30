import Link from "next/link";
import { redirect } from "next/navigation";
import { getStudent } from "@/lib/student-auth";
import { users } from "@/lib/db";
import { ProfileForm } from "@/components/forms";

export const metadata = { title: "Edit profile · SkillBridge", robots: { index: false } };

export default async function EditProfile() {
  const student = await getStudent();
  if (!student) redirect("/login?next=/me/edit");
  const u = await (await users()).findByEmail(student.email);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <Link href="/me" className="text-sm text-slate-500 hover:text-slate-800">← Back to profile</Link>
        <h1 className="text-3xl font-semibold tracking-tight">Edit profile</h1>
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white px-5 py-6 sm:px-8">
        <ProfileForm
          values={{
            name: u?.name ?? student.name,
            headline: u?.headline,
            location: u?.location,
            github: u?.github,
            linkedin: u?.linkedin,
            website: u?.website,
            isPublic: u?.isPublic,
          }}
        />
      </section>
    </div>
  );
}
