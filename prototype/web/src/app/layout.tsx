import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { getStudent } from "@/lib/student-auth";
import { isAdminEmail } from "@/lib/admin";
import { studentLogout } from "./actions";
import "./globals.css";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SkillBridge",
  description: "Certify your skill on short, real-style challenges.",
};

const version = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const student = await getStudent();
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-3 text-sm text-slate-600">
            <div className="flex items-center gap-5">
              <Link href="/" className="text-lg font-semibold tracking-tight text-slate-900">
                Skill<span className="text-emerald-600">Bridge</span>
              </Link>
              <Link href="/challenges" className="hover:text-slate-900">Challenges</Link>
              <Link href="/how-it-works" className="hover:text-slate-900">How it works</Link>
            </div>
            <div className="flex items-center gap-4">
              {student ? (
                <>
                  {isAdminEmail(student.email) && (
                    <Link href="/admin" className="font-medium text-indigo-700 hover:text-indigo-900">Admin</Link>
                  )}
                  <Link href="/me" className="hover:text-slate-900">Profile</Link>
                  <form action={studentLogout}>
                    <button className="rounded-md border border-slate-300 px-2 py-0.5 text-xs hover:bg-slate-50">Sign out</button>
                  </form>
                </>
              ) : (
                <Link href="/login" className="font-medium text-emerald-700 hover:text-emerald-900">Sign in</Link>
              )}
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-4xl px-4 pt-6 pb-8 text-xs text-slate-500">
          Pilot prototype. Challenges are examples written by the SkillBridge team; payments are not live.
          <span className="float-right font-mono">v {version}</span>
        </footer>
      </body>
    </html>
  );
}
