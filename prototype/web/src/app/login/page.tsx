import Link from "next/link";
import { StudentAuthForm } from "@/components/forms";

export const metadata = { title: "Sign in · SkillBridge", robots: { index: false } };

export default async function StudentLogin({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const n = typeof next === "string" ? next : undefined;
  return (
    <div className="mx-auto max-w-md">
      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white px-6 py-8 sm:px-10">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="text-slate-600">Welcome back. Sign in to submit and see your results.</p>
        </div>
        <StudentAuthForm mode="login" next={n} />
        <p className="text-center text-sm text-slate-600">
          New to SkillBridge?{" "}
          <Link href={n ? `/signup?next=${encodeURIComponent(n)}` : "/signup"} className="font-medium text-emerald-700 hover:text-emerald-900">
            Create an account
          </Link>
        </p>
      </section>
    </div>
  );
}
