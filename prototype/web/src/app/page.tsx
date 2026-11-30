import Link from "next/link";
import { challenges, getChallenge } from "@/lib/challenges";
import { Badge, Card, RubricTable, button, buttonGhost } from "@/components/ui";

const CTA = "View the challenges and certify yourself";

const pros = [
  ["Published rubric", "You see exactly how you will be graded before you start."],
  ["A person reviews every pass", "No certificate is issued on the AI's word alone."],
  ["Proof, not just a badge", "The certificate shows your rubric scores and reviewer feedback, so recruiters can inspect the work."],
  ["Free to try", "€15 only if you pass and a reviewer approves."],
  ["Two attempts", "You get 2 attempts per challenge."],
];

const steps = [
  "Pick a challenge.",
  "Submit your code and a README.",
  "AI scores each rubric criterion; fixed rules decide pass or fail.",
  "A reviewer approves, and you get a shareable certificate.",
];

const evidence = [
  {
    figure: "+6%",
    text: "Showing a certificate on LinkedIn raised new employment by about 6%, and about 12% for candidates with the weakest profiles.",
    source: "Athey & Palikot, Stanford field experiment with Coursera learners. Research on certificates in general, not SkillBridge results.",
  },
  { figure: "24.5%", text: "of under-25s in Spain are unemployed.", source: "INE, Q1 2026." },
  { figure: "7%", text: "New graduates are 7% of Big Tech hires.", source: "SignalFire, 2025." },
  {
    figure: "7% → 15%",
    text: "Employers reporting cheating in assessments doubled, from 7% to 15%. That's why a person reviews every pass.",
    source: "ISE, Dec 2025.",
  },
];

// Static example: fictional candidate, no DB read.
const example = getChallenge("csv-validator")!;
const exampleScores = [
  { criterionId: "correctness", score: 4, reason: "All four error types reported with correct line numbers." },
  { criterionId: "edge-cases", score: 3, reason: "Handles quoted commas and the empty file; trailing whitespace in emails not trimmed." },
  { criterionId: "code-quality", score: 3, reason: "Uses the csv module and small functions; one long validation loop." },
  { criterionId: "explanation", score: 3, reason: "Clear run steps and a justified choice of streaming the file." },
];

export default function Home() {
  return (
    <div className="space-y-16">
      <section className="space-y-5 pt-4">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Prove what you can build</h1>
        <p className="max-w-2xl text-lg text-slate-600">
          Solve a short, realistic coding challenge. Get graded against a published rubric, reviewed by a person, and
          share a certificate recruiters can actually inspect.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/challenges" className={button}>{CTA}</Link>
          <Link href="/how-it-works" className="text-sm font-medium text-indigo-700 hover:underline">How it works →</Link>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Why certify with SkillBridge</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pros.map(([title, body]) => (
            <Card key={title} className="space-y-1">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-sm text-slate-600">{body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s} className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="text-sm font-semibold text-indigo-700">Step {i + 1}</div>
              <p className="mt-1 text-slate-700">{s}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Why proof of skill matters</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {evidence.map((e) => (
            <Card key={e.figure} className="space-y-2">
              <div className="text-3xl font-semibold text-indigo-700">{e.figure}</div>
              <p className="text-slate-700">{e.text}</p>
              <p className="text-xs text-slate-500">Source: {e.source}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Challenges modelled on real teams</h2>
        <p className="max-w-2xl text-slate-600">
          These are examples written by the SkillBridge team to reflect the kind of work real teams do. No company
          supplied them.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {challenges.map((c) => (
            <Card key={c.id} className="space-y-1">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.companyStyle}</div>
              <h3 className="font-semibold">{c.title}</h3>
            </Card>
          ))}
        </div>
        <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold">Hiring interns? Set a challenge for your company</h3>
            <p className="text-sm text-slate-600">Company challenges open after the pilot.</p>
          </div>
          <Link href="/how-it-works" className={buttonGhost}>How company challenges work</Link>
        </Card>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">What your certificate looks like</h2>
        <Card className="space-y-4 border-indigo-200">
          <div className="flex flex-wrap gap-2">
            <Badge tone="indigo">SkillBridge certificate</Badge>
            <Badge tone="amber">Example certificate</Badge>
          </div>
          <div>
            <p className="text-2xl font-semibold tracking-tight">Alex García</p>
            <p className="text-slate-700">
              passed <span className="font-medium">{example.title}</span> ({example.role}).
            </p>
          </div>
          <RubricTable challenge={example} scores={exampleScores} />
          <div className="space-y-1">
            <h3 className="font-semibold">Reviewer feedback</h3>
            <p className="text-slate-700">
              Solid, well-tested validator. Next step: trim whitespace before validating emails.
            </p>
          </div>
        </Card>
      </section>

      <section className="rounded-xl bg-indigo-600 p-8 text-center text-white">
        <h2 className="text-2xl font-semibold tracking-tight">Ready to prove it?</h2>
        <p className="mt-2 text-indigo-100">Free to try. €15 only if you pass and a reviewer approves.</p>
        <Link
          href="/challenges"
          className="mt-5 inline-flex items-center justify-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
        >
          {CTA}
        </Link>
      </section>
    </div>
  );
}
