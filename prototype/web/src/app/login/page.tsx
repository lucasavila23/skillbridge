import { StudentLoginForm } from "@/components/forms";

export const metadata = { title: "Sign in · SkillBridge", robots: { index: false } };

// Pilot placeholder styled like Google's account chooser. No Google account or OAuth is involved.
export default async function StudentLogin({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-md">
      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white px-6 py-8 sm:px-10">
        <div className="space-y-2 text-center">
          {/* A plain text "G" in four colours, not Google's logo. */}
          <div
            aria-hidden
            className="inline-block bg-clip-text text-5xl font-bold text-transparent"
            style={{ backgroundImage: "conic-gradient(from -45deg, #ea4335 0 25%, #4285f4 0 50%, #34a853 0 75%, #fbbc05 0)" }}
          >
            G
          </div>
          <h1 className="text-2xl font-normal">Sign in with Google</h1>
          <p className="text-slate-600">to continue to SkillBridge</p>
        </div>
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
          Pilot placeholder: no Google account is used. We only keep the name and email you type.
        </p>
        <StudentLoginForm next={typeof next === "string" ? next : undefined} />
      </section>
    </div>
  );
}
