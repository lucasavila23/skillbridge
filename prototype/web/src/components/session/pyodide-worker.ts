import type { Files } from "@/lib/types";

const TIMEOUT_MS = 10_000;

// Runs in a Blob-URL worker so no bundler config is needed. Session files go to /session so imports between them work.
const SOURCE = `
importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js");
const ready = loadPyodide();
const D = "/session";
onmessage = async ({ data: { files, main } }) => {
  let py;
  try { py = await ready; } catch (e) { postMessage({ type: "done", error: "Could not load Python: " + e }); return; }
  py.setStdout({ batched: (text) => postMessage({ type: "line", kind: "out", text }) });
  py.setStderr({ batched: (text) => postMessage({ type: "line", kind: "err", text }) });
  try { py.FS.mkdir(D); } catch {}
  for (const n of py.FS.readdir(D)) if (n !== "." && n !== "..") py.FS.unlink(D + "/" + n);
  for (const f of files) py.FS.writeFile(D + "/" + f.name, f.content);
  try {
    await py.loadPackagesFromImports(files.filter((f) => f.name.endsWith(".py")).map((f) => f.content).join("\\n"));
    postMessage({ type: "start" });
    py.globals.set("MAIN", main);
    py.runPython(\`
import os, sys, runpy
sys.dont_write_bytecode = True
os.chdir("/session")
if "/session" not in sys.path: sys.path.insert(0, "/session")
for m in [k for k, v in list(sys.modules.items()) if (getattr(v, "__file__", "") or "").startswith("/session/")]: del sys.modules[m]
runpy.run_path(MAIN, run_name="__main__")
\`);
    postMessage({ type: "done" });
  } catch (e) {
    // Drop the runpy/pyodide frames: show the traceback from the student's own files.
    const lines = String(e.message ?? e).split("\\n");
    const i = lines.findIndex((l) => l.includes('File "/session/'));
    postMessage({ type: "done", error: (i > 0 ? ["Traceback (most recent call last):", ...lines.slice(i)] : lines).join("\\n").trim() });
  }
};
`;

let worker: Worker | null = null;

/** Runs `main` with all session files on disk. Resolves "ok" or an error message. */
export function runPython(files: Files, main: string, onLine: (kind: "out" | "err", text: string) => void): Promise<string> {
  worker ??= new Worker(URL.createObjectURL(new Blob([SOURCE], { type: "text/javascript" })));
  const w = worker;
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const end = (r: string, kill = false) => {
      clearTimeout(timer);
      w.onmessage = w.onerror = null;
      if (kill) {
        w.terminate();
        if (worker === w) worker = null; // recreated on the next run
      }
      resolve(r);
    };
    w.onmessage = ({ data }) => {
      if (data.type === "line") onLine(data.kind, data.text);
      else if (data.type === "start") timer = setTimeout(() => end("Stopped: took longer than 10 s", true), TIMEOUT_MS);
      else if (data.type === "done") end(data.error ?? "ok");
    };
    w.onerror = (e) => end(`Could not start Python: ${e.message || "network error"}`, true);
    w.postMessage({ files, main });
  });
}
