import Link from "next/link";
import { challenges, getChallenge, totalMax } from "@/lib/challenges";

const CTA = "View the challenges and certify yourself";

// ---- inline icons (no icon library) ----
const paths = {
  arrow: "M5 12h14M13 6l6 6-6 6",
  check: "M5 13l4 4L19 7",
  doc: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4",
  badge: "M12 15a6 6 0 100-12 6 6 0 000 12zM8.5 14L7 21l5-3 5 3-1.5-7",
  euro: "M17 6.5A7 7 0 007 12a7 7 0 0010 5.5M4 10h9M4 14h9",
  retry: "M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0012 2.5M18.5 9a7 7 0 00-12-2.5",
  code: "M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6",
  building: "M4 21V5l8-2v18M12 21V9l8 2v10M8 9h.01M8 13h.01M8 17h.01M16 14h.01M16 18h.01",
};
function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}

function PrimaryCTA({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/challenges"
      className={`group inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:shadow-xl hover:shadow-indigo-600/30 hover:brightness-110 ${className}`}
    >
      {CTA}
      <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />
    </Link>
  );
}

const example = getChallenge("csv-validator")!;
const exampleScores = [4, 3, 3, 3];
const exampleTotal = exampleScores.reduce((a, b) => a + b, 0);

const steps = [
  { icon: "code", title: "Pick a challenge", text: "A 2–3 hour task modelled on a real team's work. Brief and rubric are public before you start." },
  { icon: "doc", title: "Submit your work", text: "Upload your code and a README explaining your approach. Two attempts per challenge." },
  { icon: "spark", title: "AI scores the rubric", text: "Every criterion gets a score and a reason. Fixed rules, not the AI, decide pass or fail." },
  { icon: "user", title: "A person reviews it", text: "A reviewer checks every pass and edits the feedback. Then you get a shareable certificate." },
] as const;

const evidence = [
  { stat: "+6%", text: "new employment after showing a certificate on LinkedIn, and +12% for the weakest profiles.", source: "Athey & Palikot, Stanford field experiment with Coursera learners. Research on certificates in general, not SkillBridge results." },
  { stat: "24.5%", text: "of under-25s in Spain are unemployed.", source: "INE, Q1 2026" },
  { stat: "7%", text: "of Big Tech hires are new graduates.", source: "SignalFire, 2025" },
  { stat: "7% → 15%", text: "of employers report cheating in assessments, double in a year. That's why a person reviews every pass.", source: "ISE, Dec 2025" },
];

const faqs = [
  ["Is it graded only by AI?", "No. The AI scores each rubric criterion with a reason, fixed rules turn the scores into pass or fail, and a SkillBridge reviewer checks every pass before a certificate exists."],
  ["What does it cost?", "Trying a challenge is free. The certificate is €15, and only if you pass and a reviewer approves. During the pilot payments are not live, so the certificate is issued free."],
  ["What if I don't pass?", "You see your score for every criterion and the reason, and you get a second attempt."],
  ["Who sees my work?", "Your result page is private to you. Only the certificate link is public, and only if you choose to share it."],
  ["Who writes the challenges?", "During the pilot, the SkillBridge team writes them as examples, modelled on the work of real teams. Company-set challenges open after the pilot."],
];

export default function Home() {
  return (
    <div className="-mt-8 -mb-8">
      {/* ---------- HERO ---------- */}
      <section className="bleed relative overflow-hidden border-b border-slate-200/70">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_75%)]" />
        <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[34rem] w-[34rem] -translate-x-[70%] rounded-full bg-indigo-400/30 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -top-20 left-1/2 h-[28rem] w-[28rem] translate-x-[10%] rounded-full bg-fuchsia-400/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute top-60 left-1/2 h-[22rem] w-[22rem] -translate-x-1/2 rounded-full bg-sky-300/25 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 sm:py-28 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/70 px-3 py-1 text-xs font-medium text-indigo-700 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Pilot open · free to try
            </span>
            <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl">
              Prove what you can build.{" "}
              <span className="bg-linear-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
                Get certified by people who check the work.
              </span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-slate-600">
              Solve a short, realistic coding challenge. It&apos;s graded against a rubric you see up front, every pass is
              reviewed by a person, and you get a certificate recruiters can actually open and inspect.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <PrimaryCTA />
              <a href="#how" className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white/70 px-6 py-3.5 text-sm font-semibold text-slate-800 backdrop-blur transition hover:bg-white">
                See how it works
              </a>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {["Rubric published up front", "Every pass human-reviewed", "€15 only if you pass"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Icon name="check" className="h-4 w-4 text-emerald-600" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* product visual */}
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-4 rounded-[2rem] bg-linear-to-br from-indigo-500/20 via-violet-500/10 to-fuchsia-500/20 blur-2xl" aria-hidden />
            <div className="relative rotate-1 rounded-2xl border border-white/60 bg-white/90 p-6 shadow-2xl shadow-indigo-900/10 backdrop-blur transition duration-500 hover:rotate-0">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                  <Icon name="badge" className="h-3.5 w-3.5" /> SkillBridge certificate
                </span>
              </div>
              <p className="mt-5 text-2xl font-semibold tracking-tight">Alex García</p>
              <p className="text-sm text-slate-600">
                passed <span className="font-medium text-slate-900">{example.title}</span>
                <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">Example</span>
              </p>
              <div className="mt-5 space-y-3">
                {example.rubric.map((c, i) => (
                  <div key={c.id}>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700">{c.title}</span>
                      <span className="font-mono text-slate-500">{exampleScores[i]}/{c.maxScore}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                      <div className="h-1.5 rounded-full bg-linear-to-r from-indigo-500 to-violet-500" style={{ width: `${(exampleScores[i] / c.maxScore) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-800">Reviewer: </span>
                Solid, well-tested validator. Next step: trim whitespace before validating emails.
              </div>
            </div>
            <div className="absolute -bottom-6 -left-6 hidden motion-safe:animate-float rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg sm:block">
              <p className="text-[11px] text-slate-500">AI rubric score</p>
              <p className="font-mono text-sm font-semibold text-slate-900">{exampleTotal}/{totalMax(example)} · pass mark {example.passMark}</p>
            </div>
            <div className="absolute -top-5 -right-3 hidden items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 shadow-lg [animation-delay:1.5s] motion-safe:animate-float sm:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Icon name="check" className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-semibold text-emerald-800">Approved by a reviewer</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- EVIDENCE BAND ---------- */}
      <section className="bleed bg-slate-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-300">Why proof of skill matters</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight">Getting a first job is hard. Showing real work helps.</h2>
          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {evidence.map((e) => (
              <div key={e.stat} className="flex flex-col gap-3 bg-slate-950 p-6">
                <p className="bg-linear-to-r from-indigo-300 to-fuchsia-300 bg-clip-text text-4xl font-semibold tracking-tight text-transparent">{e.stat}</p>
                <p className="text-sm leading-relaxed text-slate-300">{e.text}</p>
                <p className="mt-auto text-[11px] leading-snug text-slate-500">{e.source}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- HOW IT WORKS ---------- */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">How it works</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">From challenge to certificate in four steps</h2>
        </div>
        <ol className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div aria-hidden className="absolute top-7 right-[12%] left-[12%] hidden h-px bg-linear-to-r from-indigo-200 via-violet-300 to-fuchsia-200 lg:block" />
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center gap-3">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-600/30">
                  <Icon name={s.icon} className="h-6 w-6" />
                </span>
                <span className="font-mono text-xs text-slate-400">0{i + 1}</span>
              </div>
              <h3 className="mt-5 font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- WHY US (bento) ---------- */}
      <section className="bleed border-y border-slate-200/70 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Why certify with SkillBridge</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">A certificate that shows the work, not just a badge</h2>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-linear-to-br from-indigo-50 to-white p-7 md:col-span-2 md:row-span-2">
              <Icon name="doc" className="h-7 w-7 text-indigo-600" />
              <h3 className="mt-4 text-xl font-semibold">Proof recruiters can inspect</h3>
              <p className="mt-2 max-w-md text-slate-600">
                Your certificate shows the score for every rubric criterion and the reviewer&apos;s feedback, so a recruiter sees
                exactly what you did well.
              </p>
              <div className="mt-6 space-y-2 rounded-xl border border-slate-200 bg-white p-4">
                {example.rubric.map((c, i) => (
                  <div key={c.id} className="flex items-center justify-between gap-4 text-sm">
                    <span className="flex items-center gap-2 text-slate-700">
                      {c.title}
                      {c.mustPass && <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">must pass</span>}
                    </span>
                    <span className="font-mono text-slate-500">{exampleScores[i]}/{c.maxScore}</span>
                  </div>
                ))}
              </div>
            </div>
            {[
              { icon: "user", title: "A person reviews every pass", text: "No certificate is issued on the AI's word alone." },
              { icon: "shield", title: "Rules decide, not the AI", text: "The AI only scores. Published thresholds decide pass or fail." },
              { icon: "euro", title: "Free to try", text: "€15 only if you pass and a reviewer approves." },
              { icon: "retry", title: "Two attempts", text: "Learn from the feedback and try again." },
            ].map((f) => (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-indigo-200 hover:shadow-sm">
                <Icon name={f.icon as keyof typeof paths} className="h-6 w-6 text-indigo-600" />
                <h3 className="mt-3 font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- CHALLENGES ---------- */}
      <section className="mx-auto max-w-6xl px-4 py-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Challenges</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Modelled on real teams</h2>
            <p className="mt-2 text-slate-600">Examples written by the SkillBridge team for the pilot. No company supplied them.</p>
          </div>
          <Link href="/challenges" className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-700 hover:text-indigo-900">
            All challenges <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {challenges.map((c) => (
            <Link key={c.id} href={`/challenges/${c.id}`} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg">
              <div aria-hidden className="absolute -top-16 -right-16 h-40 w-40 rounded-full bg-indigo-100 opacity-0 blur-2xl transition group-hover:opacity-100" />
              <div className="relative">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.companyStyle}</p>
                <h3 className="mt-2 text-xl font-semibold group-hover:text-indigo-700">{c.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{c.summary}</p>
                <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">{c.role}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">{c.timeEstimate}</span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-800 ring-1 ring-amber-200">Example</span>
                </div>
                <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-indigo-700">
                  Start this challenge <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------- COMPANIES ---------- */}
      <section className="mx-auto max-w-6xl px-4 pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-slate-900 via-indigo-950 to-slate-900 p-8 text-white sm:p-12">
          <div aria-hidden className="absolute -right-20 -bottom-24 h-72 w-72 rounded-full bg-violet-500/30 blur-3xl" />
          <div className="relative grid gap-8 md:grid-cols-2 md:items-center">
            <div>
              <Icon name="building" className="h-8 w-8 text-indigo-300" />
              <h2 className="mt-4 text-3xl font-semibold tracking-tight">Hiring interns? Set a challenge for your company.</h2>
              <p className="mt-3 text-slate-300">
                Describe the work your team really does, set the rubric, and see candidates&apos; graded, human-reviewed
                solutions instead of guessing from CVs.
              </p>
            </div>
            <div className="space-y-4">
              <ul className="space-y-2 text-sm text-slate-200">
                {["You write the brief and the rubric", "Our AI grades, our reviewers check every pass", "You see scores, feedback and the code"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Icon name="check" className="h-4 w-4 text-emerald-400" /> {t}
                  </li>
                ))}
              </ul>
              <p className="text-sm text-slate-400">Company challenges open after the pilot.</p>
              <Link href="/how-it-works" className="inline-flex rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-semibold backdrop-blur transition hover:bg-white/20">
                How company challenges work
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="bleed border-t border-slate-200/70 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-24">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">Questions</h2>
          <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200">
            {faqs.map(([q, a]) => (
              <details key={q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {q}
                  <span className="text-xl leading-none text-slate-400 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- FINAL CTA ---------- */}
      <section className="bleed relative overflow-hidden">
        <div aria-hidden className="absolute inset-0 bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600" />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.15)_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center text-white">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">Ready to prove it?</h2>
          <p className="mx-auto mt-4 max-w-xl text-indigo-100">
            Pick a challenge, submit your work, and get a certificate that shows what you can actually do.
          </p>
          <Link href="/challenges" className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-indigo-700 shadow-xl transition hover:bg-indigo-50">
            {CTA}
            <Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
