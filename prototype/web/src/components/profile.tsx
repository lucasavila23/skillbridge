import Link from "next/link";
import type { ChallengeProgress, ChallengeState } from "@/lib/profile";
import { initials } from "@/lib/profile";
import { Badge } from "./ui";
import { canChoose, MAX_ATTEMPTS } from "@/lib/store";

type Person = { name: string; headline?: string; location?: string; github?: string; linkedin?: string; website?: string };

const short = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

export function ProfileHeader({ person, children }: { person: Person; children?: React.ReactNode }) {
  const links = [
    ["GitHub", person.github],
    ["LinkedIn", person.linkedin],
    ["Website", person.website],
  ].filter((l): l is [string, string] => !!l[1]);
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="h-20 bg-linear-to-r from-emerald-600 to-teal-500 sm:h-24" />
      <div className="space-y-4 px-5 pb-6 sm:px-8">
        <div className="-mt-10 flex flex-wrap items-end justify-between gap-3">
          <div className="grid size-20 place-items-center rounded-2xl bg-white text-2xl font-semibold text-emerald-700 shadow-sm ring-4 ring-white">
            <span className="grid size-full place-items-center rounded-2xl bg-emerald-50">{initials(person.name)}</span>
          </div>
          {children && <div className="flex flex-wrap gap-2">{children}</div>}
        </div>
        <div className="space-y-1">
          <h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">{person.name}</h1>
          {person.headline && <p className="text-slate-700">{person.headline}</p>}
          {person.location && <p className="text-sm text-slate-500">{person.location}</p>}
        </div>
        {links.length > 0 && (
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {links.map(([label, href]) => (
              <li key={label}>
                <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-emerald-700 hover:text-emerald-900">
                  {label} <span className="font-normal text-slate-500">{short(href)}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-2xl font-semibold tracking-tight">{value}</div>
      <div className="text-sm text-slate-600">{label}</div>
    </div>
  );
}

const STATE: Record<ChallengeState, [string, "green" | "red" | "amber" | "slate" | "indigo"]> = {
  "not-started": ["Not started", "slate"],
  grading: ["Grading", "slate"],
  unavailable: ["Grading unavailable", "amber"],
  "awaiting-review": ["Awaiting review", "indigo"],
  passed: ["Passed", "green"],
  certified: ["Certified", "green"],
  failed: ["Did not pass yet", "red"],
  "out-of-attempts": ["No attempts left", "red"],
};

function nextStep(p: ChallengeProgress): [string, string] {
  const c = `/challenges/${p.challenge.id}`;
  switch (p.state) {
    case "not-started": return ["Start challenge", c];
    case "failed": return ["Try again", c];
    case "certified": return ["View certificate", `/c/${p.winning!.certificate!.token}`];
    case "passed": return [canChoose(p.winning!) ? "Get your certificate" : "View result", `/r/${p.winning!.resultToken}`];
    default: return ["View result", `/r/${p.latest!.resultToken}`];
  }
}

export function ProgressCard({ p }: { p: ChallengeProgress }) {
  const [label, tone] = STATE[p.state];
  const [cta, href] = nextStep(p);
  const pct = p.best === undefined ? 0 : Math.round((p.best / p.max) * 100);
  const passPct = Math.round((p.challenge.passMark / p.max) * 100);
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{p.challenge.role}</div>
          <h3 className="font-semibold">{p.challenge.title}</h3>
        </div>
        <Badge tone={tone}>{label}</Badge>
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-slate-600">
          <span>Best score {p.best === undefined ? "–" : `${p.best} / ${p.max}`}</span>
          <span>Pass mark {p.challenge.passMark}</span>
        </div>
        <div
          className="relative h-2 rounded-full bg-slate-100"
          role="img"
          aria-label={p.best === undefined ? "No score yet" : `Best score ${p.best} of ${p.max}, pass mark ${p.challenge.passMark}`}
        >
          <div className={`h-2 rounded-full ${p.state === "certified" || p.state === "passed" ? "bg-emerald-500" : "bg-slate-400"}`} style={{ width: `${pct}%` }} />
          <div className="absolute -top-1 h-4 w-0.5 bg-slate-700" style={{ left: `${passPct}%` }} />
        </div>
        <div className="text-xs text-slate-500">Attempts used {p.attemptsUsed} of {MAX_ATTEMPTS}</div>
      </div>
      {p.state !== "out-of-attempts" && (
        <Link href={href} className="mt-auto text-sm font-medium text-emerald-700 hover:text-emerald-900">{cta} →</Link>
      )}
    </div>
  );
}
