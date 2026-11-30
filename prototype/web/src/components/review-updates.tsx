"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

function pollWhileVisible(check: () => void, intervalMs: number) {
  const checkIfVisible = () => {
    if (document.visibilityState === "visible") check();
  };
  const timer = window.setInterval(checkIfVisible, intervalMs);
  document.addEventListener("visibilitychange", checkIfVisible);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", checkIfVisible);
  };
}

export function RefreshPendingReview() {
  const router = useRouter();
  useEffect(() => pollWhileVisible(() => router.refresh(), 15_000), [router]);
  return null;
}

export function ProfileLink({ unread }: { unread: number }) {
  const router = useRouter();
  useEffect(() => {
    const controller = new AbortController();
    let checking = false;
    const stop = pollWhileVisible(async () => {
      if (checking) return;
      checking = true;
      try {
        const response = await fetch("/api/me/review-updates", { signal: controller.signal, cache: "no-store" });
        if (response.ok && (await response.json()).unread !== unread) router.refresh();
      } catch {
        // A later poll picks up the saved decision when the connection returns.
      } finally {
        checking = false;
      }
    }, 30_000);
    return () => {
      stop();
      controller.abort();
    };
  }, [router, unread]);

  return (
    <Link href={unread ? "/me#review-updates" : "/me"} className="inline-flex items-center gap-1.5 hover:text-slate-900">
      Profile
      <span aria-live="polite" aria-atomic="true">
        {unread > 0 && (
          <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-xs font-semibold text-white">
            {unread}<span className="sr-only"> unread review {unread === 1 ? "notification" : "notifications"}</span>
          </span>
        )}
      </span>
    </Link>
  );
}
