"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { unstable_isUnrecognizedActionError, useRouter } from "next/navigation";
import CodeMirror, { EditorView, type ViewUpdate } from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { markdown } from "@codemirror/lang-markdown";
import { oneDark } from "@codemirror/theme-one-dark";
import { submitLiveSession } from "@/app/actions";
import { ALLOWED_EXT, MAX_CODE_FILES } from "@/lib/submission-rules";
import type { ChatMsg, Challenge, Files, SessionEvent } from "@/lib/types";
import { HelperPanel } from "./HelperPanel";
import { runPython } from "./pyodide-worker";

export type WorkspaceProps = { sessionId: string; challenge: Challenge; files: Files; deadline: string; chat: ChatMsg[] };

const BRIEF = "__brief";
const README = "README.md";
const SAVE_EVERY_MS = 10_000;
const NAME = /^[\w.-]{1,60}$/;
const ext = (n: string) => (n.includes(".") ? n.slice(n.lastIndexOf(".")).toLowerCase() : "");
const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const hhmm = (d: Date) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// Editor chrome to match the slate workspace instead of one-dark's grey.
const slateTheme = EditorView.theme(
  {
    "&": { backgroundColor: "#0f172a", height: "100%", fontSize: "13.5px" },
    ".cm-gutters": { backgroundColor: "#0f172a", borderRight: "1px solid #1e293b" },
    ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#1e293b80" },
    ".cm-scroller": { fontFamily: "var(--font-geist-mono), ui-monospace, monospace" },
  },
  { dark: true },
);

type Save = { kind: "idle" | "saving" | "saved" | "offline" | "error"; at?: Date; error?: string };
type Line = { kind: "out" | "err" | "info"; text: string };

export function Workspace({ sessionId, challenge, files: initialFiles, deadline, chat }: WorkspaceProps) {
  const [files, setFiles] = useState(initialFiles);
  const [active, setActive] = useState(initialFiles.find((f) => f.name.endsWith(".py"))?.name ?? initialFiles[0]?.name ?? BRIEF);
  const [now, setNow] = useState<number | null>(null);
  const [saveState, setSaveState] = useState<Save>({ kind: "idle" });
  const [cameraOff, setCameraOff] = useState(false);
  const [away, setAway] = useState<number | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [running, setRunning] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState<"manual" | "timeout" | null>(null);
  const [submitError, setSubmitError] = useState<string>();
  const [nameEdit, setNameEdit] = useState<{ mode: "add" | "rename"; value: string; error?: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Latest values for listeners and timers that outlive a render.
  const filesRef = useRef(files);
  const activeRef = useRef(active);
  useEffect(() => {
    filesRef.current = files;
    activeRef.current = active;
  }, [files, active]);
  const router = useRouter();
  const events = useRef<SessionEvent[]>([]);
  const typed = useRef(0);
  const lastSaved = useRef(JSON.stringify(initialFiles));
  const saving = useRef(false);
  const hiddenAt = useRef<number | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const autoSubmitted = useRef(false);

  const log = useCallback((e: SessionEvent) => events.current.push(e), []);

  // ---- autosave ----
  const payload = () => {
    const ev = events.current.slice();
    return { body: { files: filesRef.current, events: ev, typedChars: typed.current }, ev: ev.length, typed: typed.current };
  };
  const acked = (p: ReturnType<typeof payload>) => {
    events.current.splice(0, p.ev);
    typed.current -= p.typed;
    lastSaved.current = JSON.stringify(p.body.files);
  };
  const save = useCallback(async (force = false) => {
    if (saving.current) return;
    const p = payload();
    if (!force && !p.ev && !p.typed && JSON.stringify(p.body.files) === lastSaved.current) return;
    saving.current = true;
    setSaveState((s) => ({ ...s, kind: "saving" }));
    try {
      const res = await fetch(`/api/session/${sessionId}/save`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(p.body),
        keepalive: true,
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data.resultToken) router.replace(`/r/${data.resultToken}`);
      else if (res.ok) {
        acked(p);
        setSaveState({ kind: "saved", at: new Date() });
      } else if (res.status === 400) setSaveState({ kind: "error", error: data.error ?? "Not saved." });
      else setSaveState({ kind: "offline" });
    } catch {
      setSaveState({ kind: "offline" });
    } finally {
      saving.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, router]);

  useEffect(() => {
    const id = setInterval(() => save(), SAVE_EVERY_MS);
    const onHide = () => {
      const p = payload();
      if (navigator.sendBeacon(`/api/session/${sessionId}/save`, new Blob([JSON.stringify(p.body)], { type: "application/json" }))) acked(p);
    };
    addEventListener("pagehide", onHide);
    return () => {
      clearInterval(id);
      removeEventListener("pagehide", onHide);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [save, sessionId]);

  // ---- tab switches ----
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        hiddenAt.current = Date.now();
        log({ t: Date.now(), type: "tab-hidden" });
        save(true);
      } else {
        log({ t: Date.now(), type: "tab-visible" });
        if (hiddenAt.current) setAway(Math.round((Date.now() - hiddenAt.current) / 1000));
        hiddenAt.current = null;
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [log, save]);

  // ---- camera: on/off is logged, nothing is recorded or uploaded ----
  const camOff = useRef(false);
  const setCamera = useCallback((off: boolean) => {
    if (camOff.current !== off) log({ t: Date.now(), type: off ? "camera-off" : "camera-on" });
    camOff.current = off;
    setCameraOff(off);
  }, [log]);
  const startCamera = useCallback(
    () =>
      navigator.mediaDevices.getUserMedia({ video: true, audio: false }).then(
        (s) => {
          stream.current?.getTracks().forEach((t) => t.stop());
          stream.current = s;
          if (video.current) video.current.srcObject = s;
          s.getVideoTracks()[0].addEventListener("ended", () => setCamera(true));
          setCamera(false);
        },
        () => setCamera(true),
      ),
    [setCamera],
  );
  useEffect(() => {
    startCamera();
    return () => stream.current?.getTracks().forEach((t) => t.stop());
  }, [startCamera]);

  // ---- timer ----
  const submit = useCallback(async (why: "manual" | "timeout") => {
    setSubmitting(why);
    setConfirming(false);
    setSubmitError(undefined);
    await save(true); // flush queued events; submit itself only sends the files
    const r = await submitLiveSession(sessionId, filesRef.current).catch((e) => {
      // Page from an older deployment: reload to get the new version. Work is saved by the autosave above.
      if (unstable_isUnrecognizedActionError(e)) location.reload();
      return { error: "Could not submit. Your work is saved; try again." };
    });
    if (r?.error) {
      setSubmitError(r.error);
      setSubmitting(null);
    }
  }, [save, sessionId]);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const left = now === null ? null : +new Date(deadline) - now;
  useEffect(() => {
    if (left !== null && left <= 0 && !autoSubmitted.current) {
      autoSubmitted.current = true;
      submit("timeout");
    }
  }, [left, submit]);

  // ---- editor ----
  const file = files.find((f) => f.name === active);
  // Integrity capture: typed volume vs. pastes (drag-drop counts as a paste).
  const onUpdate = (u: ViewUpdate) => {
    for (const tr of u.transactions) {
      if (!tr.docChanged) continue;
      let chars = 0, lines = 0;
      tr.changes.iterChanges((_a, _b, _c, _d, ins) => {
        chars += ins.length;
        lines += ins.lines;
      });
      if (tr.isUserEvent("input.paste") || tr.isUserEvent("input.drop"))
        log({ t: Date.now(), type: "paste", file: activeRef.current, chars, lines });
      else if (tr.isUserEvent("input")) typed.current += chars;
    }
  };
  const fileExt = file ? ext(file.name) : "";
  const extensions = useMemo(
    () => [slateTheme, oneDark, EditorView.lineWrapping, ...(fileExt === ".py" ? [python()] : fileExt === ".md" ? [markdown()] : [])],
    [fileExt],
  );
  const setContent = (content: string) => setFiles((fs) => fs.map((f) => (f.name === activeRef.current ? { ...f, content } : f)));

  // ---- files ----
  function checkName(name: string, current?: string) {
    if (!NAME.test(name)) return "Use letters, numbers, dots, dashes or underscores (max 60).";
    if (!ALLOWED_EXT.includes(ext(name))) return `Allowed types: ${ALLOWED_EXT.join(" ")}`;
    if (name.toLowerCase() === "readme.md") return "There is already a README.md.";
    if (files.some((f) => f.name.toLowerCase() === name.toLowerCase() && f.name !== current)) return "A file with that name exists.";
  }
  function commitName() {
    if (!nameEdit) return;
    const name = nameEdit.value.trim();
    const error = checkName(name, nameEdit.mode === "rename" ? active : undefined);
    if (error) return setNameEdit({ ...nameEdit, error });
    if (nameEdit.mode === "add") setFiles((fs) => [...fs.filter((f) => f.name !== README), { name, content: "" }, ...fs.filter((f) => f.name === README)]);
    else setFiles((fs) => fs.map((f) => (f.name === active ? { ...f, name } : f)));
    setActive(name);
    setNameEdit(null);
  }
  function deleteActive() {
    const rest = files.filter((f) => f.name !== active);
    setFiles(rest);
    setActive(rest.find((f) => f.name !== README)?.name ?? README);
    setConfirmDelete(false);
  }
  const codeFiles = files.filter((f) => f.name !== README).length;

  // ---- run ----
  const runTarget = file && fileExt === ".py" ? file.name : files.some((f) => f.name === "main.py") ? "main.py" : null;
  async function run() {
    if (!runTarget || running) return;
    setRunning(true);
    setLines([{ kind: "info", text: `$ python ${runTarget}` }]);
    log({ t: Date.now(), type: "run" });
    const r = await runPython(filesRef.current, runTarget, (kind, text) => setLines((l) => [...l, { kind, text }]));
    setLines((l) => [...l, { kind: r === "ok" ? "info" : "err", text: r === "ok" ? "Finished." : r }]);
    setRunning(false);
  }

  const timerTone =
    left === null ? "text-slate-700 bg-slate-100" : left < 120_000 ? "text-rose-700 bg-rose-50 ring-rose-200" : left < 600_000 ? "text-amber-800 bg-amber-50 ring-amber-200" : "text-slate-800 bg-slate-100 ring-slate-200";
  const tab = (on: boolean) =>
    `flex h-9 items-center gap-2 border-r border-slate-800 px-3 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 ${on ? "bg-slate-900 text-slate-100 shadow-[inset_0_2px_0_0_#10b981]" : "text-slate-400 hover:bg-slate-900/60 hover:text-slate-200"}`;
  const tool = "rounded px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-400";

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 p-8 text-center lg:hidden">
        <div className="max-w-sm space-y-2">
          <h1 className="text-lg font-semibold">Live sessions need a laptop or desktop screen</h1>
          <p className="text-sm text-slate-600">Make this window wider (at least 1024 px) or open the session on a bigger screen. The clock keeps running.</p>
          {left !== null && <p className="font-mono text-sm text-slate-800">{clock(left)} left</p>}
        </div>
      </div>

      <div className="fixed inset-0 z-50 hidden flex-col bg-slate-100 text-slate-900 lg:flex">
        {/* top bar */}
        <header className="flex h-16 shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-4">
          <Link href="/" className="text-base font-semibold tracking-tight">
            Skill<span className="text-emerald-600">Bridge</span>
          </Link>
          <span className="h-5 w-px bg-slate-200" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{challenge.title}</div>
            <div className="text-xs text-slate-500">Live session · {challenge.role}</div>
          </div>

          <SaveStatus s={saveState} />

          <div role="timer" aria-label="Time left" className={`rounded-lg px-3 py-1.5 font-mono text-base font-semibold tabular-nums ring-1 ${timerTone}`}>
            {left === null ? "--:--" : clock(left)}
          </div>

          <div className="relative h-[54px] w-24 overflow-hidden rounded-md bg-slate-900 ring-1 ring-slate-300" title="Camera preview. Nothing is recorded.">
            <video ref={video} autoPlay muted playsInline aria-label="Your camera preview" className="h-full w-full scale-x-[-1] object-cover" />
            <span className={`absolute bottom-1 left-1 flex items-center gap-1 rounded bg-black/60 px-1 text-[10px] text-white`}>
              <span className={`h-1.5 w-1.5 rounded-full ${cameraOff ? "bg-rose-500" : "bg-emerald-400"}`} />
              {cameraOff ? "Off" : "On"}
            </span>
          </div>

          {confirming ? (
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 py-1 pr-1 pl-3 ring-1 ring-slate-200">
              <span className="text-sm text-slate-700">Submit now? You cannot edit after.</span>
              <button onClick={() => setConfirming(false)} className="rounded-md px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-200">Cancel</button>
              <button autoFocus onClick={() => submit("manual")} className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700">Submit</button>
            </div>
          ) : (
            <button onClick={() => setConfirming(true)} disabled={!!submitting} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-50">
              Submit
            </button>
          )}
        </header>

        {(away !== null || submitError || saveState.kind === "error") && (
          <div className="shrink-0 space-y-px">
            {away !== null && (
              <Banner tone="amber" onClose={() => setAway(null)}>You left the session for {away}s. This is noted for the reviewer.</Banner>
            )}
            {saveState.kind === "error" && <Banner tone="rose">Not saved: {saveState.error}</Banner>}
            {submitError && <Banner tone="rose" onClose={() => setSubmitError(undefined)}>{submitError}</Banner>}
          </div>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_380px]">
          {/* left: brief + editor + console */}
          <section className="relative flex min-h-0 flex-col bg-slate-950" aria-label="Editor">
            <div className="flex shrink-0 items-stretch border-b border-slate-800 bg-slate-950">
              <div role="tablist" aria-label="Brief and files" className="flex min-w-0 flex-1 overflow-x-auto">
                <button role="tab" aria-selected={active === BRIEF} onClick={() => setActive(BRIEF)} className={tab(active === BRIEF)}>
                  Brief
                </button>
                {files.map((f) => (
                  <button key={f.name} role="tab" aria-selected={active === f.name} onClick={() => { setActive(f.name); setConfirmDelete(false); }} className={`${tab(active === f.name)} font-mono`}>
                    <span className={`h-2 w-2 rounded-sm ${f.name.endsWith(".py") ? "bg-sky-400" : f.name.endsWith(".md") ? "bg-slate-500" : "bg-amber-400"}`} />
                    {f.name}
                  </button>
                ))}
                {nameEdit ? (
                  <form onSubmit={(e) => { e.preventDefault(); commitName(); }} className="flex items-center gap-1 px-2">
                    <label htmlFor="fname" className="sr-only">{nameEdit.mode === "add" ? "New file name" : "Rename file"}</label>
                    <input
                      id="fname"
                      autoFocus
                      value={nameEdit.value}
                      onChange={(e) => setNameEdit({ ...nameEdit, value: e.target.value, error: undefined })}
                      onKeyDown={(e) => e.key === "Escape" && setNameEdit(null)}
                      placeholder="utils.py"
                      aria-invalid={!!nameEdit.error}
                      aria-describedby="fname-err"
                      className="h-7 w-36 rounded border border-slate-700 bg-slate-900 px-2 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                    <button className={tool}>{nameEdit.mode === "add" ? "Add" : "Rename"}</button>
                    <button type="button" onClick={() => setNameEdit(null)} className={tool}>Cancel</button>
                  </form>
                ) : (
                  codeFiles < MAX_CODE_FILES && (
                    <button onClick={() => setNameEdit({ mode: "add", value: "" })} aria-label="Add file" title="Add file" className="px-3 text-lg leading-none text-slate-400 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-400">
                      +
                    </button>
                  )
                )}
              </div>
            </div>
            {nameEdit?.error && (
              <p id="fname-err" role="alert" className="shrink-0 bg-rose-950/60 px-3 py-1.5 text-xs text-rose-200">{nameEdit.error}</p>
            )}

            {active === BRIEF || !file ? (
              <Brief challenge={challenge} />
            ) : (
              <>
                <div className="flex h-9 shrink-0 items-center gap-1 border-b border-slate-800 bg-slate-900 px-3">
                  <span className="font-mono text-xs text-slate-500">{file.name}</span>
                  {file.name !== README && !confirmDelete && (
                    <>
                      <button onClick={() => setNameEdit({ mode: "rename", value: file.name })} className={tool}>Rename</button>
                      <button onClick={() => setConfirmDelete(true)} className={tool}>Delete</button>
                    </>
                  )}
                  {confirmDelete && (
                    <span className="flex items-center gap-1 text-xs text-slate-300">
                      Delete {file.name}?
                      <button autoFocus onClick={deleteActive} className="rounded px-2 py-1 text-rose-300 hover:bg-rose-950">Delete</button>
                      <button onClick={() => setConfirmDelete(false)} className={tool}>Keep</button>
                    </span>
                  )}
                  <span className="flex-1" />
                  {!runTarget && <span className="text-xs text-slate-500">Run works for Python files</span>}
                  <button
                    onClick={run}
                    disabled={!runTarget || running || cameraOff}
                    className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:bg-slate-700 disabled:text-slate-400"
                  >
                    <svg viewBox="0 0 12 12" className="h-3 w-3 fill-current" aria-hidden><path d="M3 1.5v9l7-4.5z" /></svg>
                    {running ? "Running…" : runTarget ? `Run ${runTarget}` : "Run"}
                  </button>
                </div>
                <div className="min-h-0 flex-1">
                  <CodeMirror
                    key={file.name}
                    value={file.content}
                    onChange={setContent}
                    onUpdate={onUpdate}
                    theme="none"
                    extensions={extensions}
                    // The completion popup takes Enter, so a fast typist silently loses newlines (seen while recording the demo).
                    basicSetup={{ autocompletion: false }}
                    readOnly={cameraOff || !!submitting}
                    height="100%"
                    className="h-full"
                    aria-label={`Editor for ${file.name}`}
                  />
                </div>
                <div className="flex h-[32%] min-h-32 shrink-0 flex-col border-t border-slate-800 bg-slate-950">
                  <div className="flex h-8 shrink-0 items-center justify-between px-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Console</span>
                    {lines.length > 0 && <button onClick={() => setLines([])} className={tool}>Clear</button>}
                  </div>
                  <pre aria-live="polite" aria-label="Console output" className="min-h-0 flex-1 overflow-auto px-3 pb-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-200">
                    {lines.length === 0 ? (
                      <span className="text-slate-600">Output of Run appears here. Python runs in your browser (first run loads it, a few seconds).</span>
                    ) : (
                      lines.map((l, i) => (
                        <div key={i} className={l.kind === "err" ? "text-rose-300" : l.kind === "info" ? "text-slate-500" : ""}>{l.text}</div>
                      ))
                    )}
                  </pre>
                </div>
              </>
            )}

            {cameraOff && (
              <div role="alertdialog" aria-labelledby="cam-title" className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm">
                <div className="max-w-sm space-y-3 rounded-xl bg-white p-6 text-center shadow-xl">
                  <h2 id="cam-title" className="font-semibold">Turn your camera back on to continue</h2>
                  <p className="text-sm text-slate-600">The camera must stay on during the session. Nothing is recorded; only on/off is logged. The clock keeps running.</p>
                  <button autoFocus onClick={startCamera} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">Turn camera on</button>
                </div>
              </div>
            )}
          </section>

          {/* right: helper */}
          <aside className="min-h-0 overflow-hidden border-l border-slate-200 bg-white" aria-label="AI helper">
            <HelperPanel sessionId={sessionId} initialChat={chat} getFiles={() => filesRef.current} disabled={cameraOff || !!submitting} />
          </aside>
        </div>

        {submitting && (
          <div role="status" className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
            <div className="flex max-w-sm items-start gap-3 rounded-xl bg-white p-6 shadow-xl">
              <span className="mt-1 h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
              <div className="space-y-1">
                <h2 className="font-semibold">{submitting === "timeout" ? "Time is up, submitting…" : "Submitting…"}</h2>
                <p className="text-sm text-slate-600">Your work is being graded. This takes about 10–30 seconds; keep this tab open.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function SaveStatus({ s }: { s: Save }) {
  const text =
    s.kind === "saving" ? "Saving…" : s.kind === "saved" && s.at ? `Saved · ${hhmm(s.at)}` : s.kind === "offline" ? "Offline, retrying" : s.kind === "error" ? "Not saved" : "Autosave on";
  const dot = s.kind === "offline" || s.kind === "error" ? "bg-rose-500" : s.kind === "saving" ? "bg-amber-400" : "bg-emerald-500";
  return (
    <span aria-live="polite" className="flex items-center gap-1.5 text-xs text-slate-500">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {text}
    </span>
  );
}

function Banner({ tone, onClose, children }: { tone: "amber" | "rose"; onClose?: () => void; children: React.ReactNode }) {
  const c = tone === "amber" ? "bg-amber-50 text-amber-900 border-amber-200" : "bg-rose-50 text-rose-900 border-rose-200";
  return (
    <div role="alert" className={`flex items-center justify-between border-b px-4 py-2 text-sm ${c}`}>
      <span>{children}</span>
      {onClose && <button onClick={onClose} className="rounded px-2 text-xs font-medium hover:underline">Dismiss</button>}
    </div>
  );
}

function Brief({ challenge: c }: { challenge: Challenge }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-white">
      <article className="mx-auto max-w-3xl space-y-6 px-8 py-8 text-slate-700">
        <div className="space-y-1">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{c.companyStyle} · {c.role}</div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{c.title}</h1>
        </div>
        <div className="space-y-3 leading-relaxed">{c.brief.map((p, i) => <p key={i}>{p}</p>)}</div>
        <div>
          <h2 className="mb-2 font-semibold text-slate-900">What to submit</h2>
          <ul className="list-disc space-y-1 pl-5">{c.deliverables.map((d) => <li key={d}>{d}</li>)}</ul>
        </div>
        <div>
          <h2 className="mb-2 font-semibold text-slate-900">How it is graded</h2>
          <ul className="divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
            {c.rubric.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                <div>
                  <div className="font-medium text-slate-900">
                    {r.title} {r.mustPass && <span className="ml-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 ring-1 ring-emerald-200">must pass · min {r.minScore}</span>}
                  </div>
                  <div className="text-slate-600">{r.description}</div>
                </div>
                <span className="shrink-0 font-mono text-slate-500">/{r.maxScore}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-slate-500">Pass mark {c.passMark}. Files: README.md plus up to {MAX_CODE_FILES} code files, 100 KB total.</p>
        </div>
      </article>
    </div>
  );
}
