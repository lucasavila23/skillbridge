"use client";

import { useEffect } from "react";
import { unstable_isUnrecognizedActionError } from "next/navigation";
import { button } from "@/components/ui";

const KEY = "sb-reloaded-at";

/**
 * A page loaded before a new deployment sends action ids the new server doesn't know.
 * Reloading picks up the new version; we do it once automatically (guarded, so no reload loop).
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const stale = unstable_isUnrecognizedActionError(error);
  useEffect(() => {
    if (!stale) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 30_000) return; // just reloaded: don't loop
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {}
    location.reload();
  }, [stale]);

  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{stale ? "SkillBridge was just updated" : "Something went wrong"}</h1>
      <p className="text-slate-600">
        {stale ? "Reloading the page to get the new version… If nothing happens, reload it yourself. Your saved work is kept." : "Try again. If it keeps happening, reload the page."}
      </p>
      <button className={button} onClick={() => (stale ? location.reload() : reset())}>
        {stale ? "Reload" : "Try again"}
      </button>
    </div>
  );
}
