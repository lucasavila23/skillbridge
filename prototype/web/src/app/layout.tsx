import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SkillBridge",
  description: "Certify your skill on short, real-style challenges.",
};

const version = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <header className="border-b border-slate-200 bg-white">
          <nav className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-lg font-semibold tracking-tight">
              Skill<span className="text-indigo-600">Bridge</span>
            </Link>
            <div className="flex gap-5 text-sm text-slate-600">
              <Link href="/" className="hover:text-slate-900">Challenges</Link>
              <Link href="/how-it-works" className="hover:text-slate-900">How it works</Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-4xl px-4 pb-8 text-xs text-slate-500">
          Pilot prototype. Challenges are examples written by the SkillBridge team; payments are not live.
          <span className="float-right font-mono">v {version}</span>
        </footer>
      </body>
    </html>
  );
}
