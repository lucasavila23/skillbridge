import type { IntegritySummary, LiveSession, SessionEvent } from "@/lib/types";
import { SESSION_MINUTES } from "@/lib/session";
import { clock, duration, noteworthy, pct, spans, THRESHOLDS } from "@/lib/integrity";
import { Card } from "@/components/ui";
import { SnapshotReplay } from "@/components/SnapshotReplay";

type Paste = Extract<SessionEvent, { type: "paste" }>;

function Tile({ label, value, sub, flag }: { label: string; value: string; sub?: string; flag?: boolean }) {
  return (
    <div className={`rounded-lg p-3 ring-1 ${flag ? "bg-amber-50 ring-amber-200" : "bg-slate-50 ring-slate-200"}`}>
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`text-lg font-semibold ${flag ? "text-amber-900" : "text-slate-900"}`}>{value}</div>
      {sub && <div className={`text-xs ${flag ? "text-amber-800" : "text-slate-500"}`}>{sub}</div>}
    </div>
  );
}

export function IntegrityPanel({ session: s, summary: m }: { session: LiveSession; summary: IntegritySummary }) {
  const start = +new Date(s.startedAt);
  const end = s.submittedAt ? +new Date(s.submittedAt) : start + m.minutes * 60_000;
  const flag = noteworthy(m);
  const pastes = s.events.filter((e): e is Paste => e.type === "paste").sort((a, b) => a.t - b.t);
  const tabAway = spans(s.events, "tab-hidden", "tab-visible", start, end);
  const camOff = spans(s.events, "camera-off", "camera-on", start, end);
  const at = (t: number) => `${pct(t, start, end)}%`;
  const width = (f: number, t: number) => `max(${pct(t, start, end) - pct(f, start, end)}%, 3px)`;
  const ticks = Array.from({ length: Math.floor((end - start) / 900_000) + 1 }, (_, i) => start + i * 900_000);
  const moments = [
    ...pastes.map((p) => ({ t: p.t, text: `Pasted ${p.lines} lines (${p.chars} chars) into ${p.file}` })),
    ...tabAway.map((x) => ({ t: x.from, text: `Left the tab for ${duration(x.to - x.from)}` })),
    ...camOff.map((x) => ({ t: x.from, text: `Camera off for ${duration(x.to - x.from)}` })),
  ].sort((a, b) => a.t - b.t);

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Live session</h2>
          <p className="text-xs text-slate-500">
            Signals for the reviewer, not a verdict. Amber marks what crossed a simple threshold (camera off &gt; {THRESHOLDS.cameraOffMs / 1000} s,
            away &gt; {THRESHOLDS.tabAwayMs / 60_000} min, a paste &gt; {THRESHOLDS.pasteLines} lines, or more pasted than typed).
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile label="Time used" value={`${m.minutes} min`} sub={`of ${SESSION_MINUTES}`} />
          <Tile label="Camera off" value={m.cameraOffMs ? duration(m.cameraOffMs) : "never"} flag={flag.camera} />
          <Tile label="Left the tab" value={`${m.tabHiddenCount}×`} sub={m.tabHiddenCount ? `${duration(m.tabHiddenMs)} in total` : undefined} flag={flag.tab} />
          <Tile
            label="Pastes"
            value={String(m.pastes)}
            sub={m.pastes ? `${m.pastedChars.toLocaleString("en-GB")} chars · largest ${m.largestPasteLines} lines` : undefined}
            flag={flag.pastes}
          />
          <Tile label="Typed" value={m.typedChars.toLocaleString("en-GB")} sub="characters" />
          <Tile label="Helper questions" value={String(m.helperQuestions)} />
          <Tile label="Code runs" value={String(m.runs)} />
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Timeline</h2>
        <div aria-hidden className="space-y-1">
          <div className="relative h-10 rounded-md bg-slate-100">
            {tabAway.map((x) => (
              <div key={`t${x.from}`} className="absolute top-0 h-1/2 rounded-sm bg-amber-300" style={{ left: at(x.from), width: width(x.from, x.to) }} />
            ))}
            {camOff.map((x) => (
              <div key={`c${x.from}`} className="absolute bottom-0 h-1/2 rounded-sm bg-slate-500" style={{ left: at(x.from), width: width(x.from, x.to) }} />
            ))}
            {pastes.map((p) => (
              <div key={`p${p.t}`} className="absolute -top-1 -bottom-1 w-0.5 bg-emerald-700" style={{ left: at(p.t) }} />
            ))}
          </div>
          <div className="relative h-4 text-xs text-slate-500">
            {ticks.map((t) => (
              <span key={t} className="absolute -translate-x-1/2 first:translate-x-0" style={{ left: at(t) }}>{Math.round((t - start) / 60_000)}′</span>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-emerald-700" />Paste</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-sm bg-amber-300" />Away from the tab</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-sm bg-slate-500" />Camera off</span>
        </div>
        <details className="text-sm">
          <summary className="cursor-pointer text-slate-600">Timeline as a list ({moments.length})</summary>
          {moments.length ? (
            <ul className="mt-2 space-y-1">
              {moments.map((x, i) => (
                <li key={i}><span className="font-mono text-slate-500">{clock(x.t, start)}</span> {x.text}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-slate-500">No pastes, tab switches or camera interruptions.</p>
          )}
        </details>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Pastes</h2>
        {pastes.length ? (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="py-2 pr-3">At</th><th className="py-2 pr-3">File</th><th className="py-2 pr-3">Lines</th><th className="py-2 pr-3">Chars</th></tr>
            </thead>
            <tbody>
              {pastes.map((p) => (
                <tr key={p.t} className={`border-b border-slate-100 ${p.lines > THRESHOLDS.pasteLines ? "bg-amber-50" : ""}`}>
                  <td className="py-2 pr-3 font-mono">{clock(p.t, start)}</td>
                  <td className="py-2 pr-3 font-mono">{p.file}</td>
                  <td className="py-2 pr-3">{p.lines}</td>
                  <td className="py-2 pr-3">{p.chars.toLocaleString("en-GB")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-slate-500">No pastes.</p>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Helper chat</h2>
        {s.chat.length ? (
          <ol className="max-h-[32rem] space-y-3 overflow-auto">
            {s.chat.map((c, i) => (
              <li key={i} className={`rounded-lg p-3 text-sm ${c.role === "user" ? "bg-slate-50 ring-1 ring-slate-200" : "bg-emerald-50/60 ring-1 ring-emerald-100"}`}>
                <div className="mb-1 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{c.role === "user" ? "Student" : "Helper"}</span> · {clock(c.t, start)}
                </div>
                <p className="whitespace-pre-wrap">{c.text}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-slate-500">The helper was not used.</p>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold">Code history</h2>
        <SnapshotReplay
          snapshots={s.snapshots.map((x) => ({ minute: Math.round((x.t - start) / 60_000), files: x.files }))}
          final={s.files}
        />
      </Card>
    </div>
  );
}
