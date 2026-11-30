"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { startLiveSession } from "@/app/actions";
import { button, buttonGhost } from "@/components/ui";

/** Camera test + "I understand" + start. The stream is only shown here, never recorded or uploaded. */
export function CameraCheck({ challengeId }: { challengeId: string }) {
  const [state, action, pending] = useActionState(startLiveSession, {});
  const [cam, setCam] = useState<"idle" | "asking" | "on" | "blocked">("idle");
  const [agreed, setAgreed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);

  function test() {
    setCam("asking");
    navigator.mediaDevices.getUserMedia({ video: true, audio: false }).then(
      (s) => {
        stream.current = s;
        if (video.current) video.current.srcObject = s;
        s.getVideoTracks()[0].addEventListener("ended", () => setCam("blocked"));
        setCam("on");
      },
      () => setCam("blocked"),
    );
  }
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="challengeId" value={challengeId} />
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-slate-900 ring-1 ring-slate-200 sm:w-64">
          <video ref={video} autoPlay muted playsInline aria-label="Camera preview" className={`h-full w-full scale-x-[-1] object-cover ${cam === "on" ? "" : "invisible"}`} />
          {cam !== "on" && (
            <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-slate-400">
              {cam === "asking" ? "Waiting for permission…" : cam === "blocked" ? "Camera blocked or not found" : "Camera preview"}
            </div>
          )}
        </div>
        <div className="space-y-3 text-sm" aria-live="polite">
          {cam === "on" ? (
            <p className="font-medium text-emerald-700">Camera works. Keep it on for the whole session.</p>
          ) : cam === "blocked" ? (
            <p className="text-rose-700">We could not use your camera. Allow camera access for this site in your browser settings, close other apps using it, then try again.</p>
          ) : (
            <p className="text-slate-600">Check your camera before you start. The preview stays on your device.</p>
          )}
          {cam !== "on" && (
            <button type="button" onClick={test} disabled={cam === "asking"} className={buttonGhost}>
              {cam === "blocked" ? "Try again" : "Test camera"}
            </button>
          )}
        </div>
      </div>

      <label className="flex items-start gap-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-200">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
        I understand: one sitting of 90 minutes, the clock does not pause, and starting uses one of my 2 attempts.
      </label>

      {state.error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{state.error}</p>}

      <button disabled={cam !== "on" || !agreed || pending} className={`${button} w-full sm:w-auto`}>
        {pending ? "Starting…" : "Start session"}
      </button>
    </form>
  );
}
