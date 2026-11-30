import Link from "next/link";
import { StudentAuthForm } from "@/components/forms";

export const metadata = { title: "Create an account · SkillBridge", robots: { index: false } };

export default async function StudentSignup({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const n = typeof next === "string" ? next : undefined;
  return (
    <div className="mx-auto max-w-md">
      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white px-6 py-8 sm:px-10">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
          <p className="text-slate-600">Free. You only pay €15 if you pass and want the certificate.</p>
        </div>
        <StudentAuthForm mode="signup" next={n} />
        <p className="text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link href={n ? `/login?next=${encodeURIComponent(n)}` : "/login"} className="font-medium text-emerald-700 hover:text-emerald-900">
            Sign in
          </Link>
        </p>
      </section>
    </div>
  );
}
