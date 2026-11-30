"use client";
import { useState } from "react";
import type { Files } from "@/lib/types";

/** Scrub through the once-a-minute snapshots; the last stop is the submitted files. */
export function SnapshotReplay({ snapshots, final }: { snapshots: { minute: number; files: Files }[]; final: Files }) {
  const stops = [...snapshots.map((s) => ({ label: `minute ${s.minute}`, files: s.files })), { label: "final (submitted)", files: final }];
  const [i, setI] = useState(stops.length - 1);
  const [name, setName] = useState(final[0]?.name ?? "");
  const files = stops[i].files;
  const file = files.find((f) => f.name === name) ?? files[0];

  return (
    <div className="space-y-3">
      <label className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-slate-600">Code at</span>
        <input
          type="range"
          min={0}
          max={stops.length - 1}
          value={i}
          onChange={(e) => setI(Number(e.target.value))}
          className="w-64 accent-emerald-600"
          aria-valuetext={stops[i].label}
        />
        <span className="font-medium">{stops[i].label}</span>
        <span className="text-slate-500">({i + 1} of {stops.length})</span>
      </label>
      <div className="flex flex-wrap gap-1" role="tablist">
        {files.map((f) => (
          <button
            key={f.name}
            role="tab"
            aria-selected={f.name === file?.name}
            onClick={() => setName(f.name)}
            className={`rounded-md px-2.5 py-1 font-mono text-xs ${f.name === file?.name ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            {f.name}
          </button>
        ))}
      </div>
      <pre className="max-h-96 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">{file?.content || "(empty)"}</pre>
    </div>
  );
}
