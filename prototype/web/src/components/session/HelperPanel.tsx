"use client";
import { useEffect, useRef, useState } from "react";
import type { ChatMsg } from "@/lib/types";
import { MAX_QUESTIONS, MAX_QUESTION_CHARS } from "@/lib/helper";

export type HelperPanelProps = { sessionId: string; initialChat: ChatMsg[]; getFiles: () => { name: string; content: string }[]; disabled?: boolean };

const STARTERS = ["Explain the brief in simpler words", "How should I structure this?", "What edge cases should I test?"];

/** Plain text with ``` fences shown as monospace blocks. No HTML injection: React escapes every string. */
function HelperText({ text }: { text: string }) {
  return (
    <>
      {text.split(/```[^\n]*\n?/).map((part, i) =>
        i % 2 ? (
          <pre key={i} className="my-1.5 overflow-x-auto rounded-md bg-zinc-900 px-3 py-2 font-mono text-xs leading-relaxed text-zinc-100">
            {part.replace(/\n$/, "")}
          </pre>
        ) : (
          <span key={i} className="whitespace-pre-wrap">{part}</span>
        ),
      )}
    </>
  );
}

export function HelperPanel({ sessionId, initialChat, getFiles, disabled }: HelperPanelProps) {
  const [chat, setChat] = useState(initialChat);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const left = MAX_QUESTIONS - chat.filter((m) => m.role === "user").length;
  const off = disabled || busy || left <= 0;

  // Braces matter: new Chrome returns a Promise from scrollIntoView, and React would call it as the cleanup.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [chat.length, busy]);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || off) return;
    setBusy(true);
    setError("");
    setDraft("");
    setChat((c) => [...c, { role: "user", text: question, t: Date.now() }]);
    try {
      const res = await fetch(`/api/session/${sessionId}/hint`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question, files: getFiles() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || typeof data.reply !== "string") throw new Error(data.error || "The helper is unavailable right now.");
      setChat((c) => [...c, { role: "helper", text: data.reply, t: Date.now() }]);
    } catch (e) {
      // Not saved server-side: take the question back out and return it to the box.
      setChat((c) => c.slice(0, -1));
      setDraft(question);
      setError(e instanceof Error ? e.message : "The helper is unavailable right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="AI helper" className="flex h-full min-h-0 flex-col border-l border-zinc-200 bg-white">
      <header className="border-b border-zinc-200 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
          <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
          AI helper
        </h2>
        <p className="mt-0.5 text-xs text-zinc-500">Hints, not answers. This chat is shared with your reviewer.</p>
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-zinc-50 px-4 py-4" aria-live="polite" aria-relevant="additions">
        {chat.length === 0 && !busy && (
          <div className="space-y-2">
            <p className="text-xs text-zinc-500">Stuck? Ask like you would ask a colleague. Try:</p>
            {STARTERS.map((s) => (
              <button
                key={s}
                type="button"
                disabled={off}
                onClick={() => ask(s)}
                className="block w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-left text-sm text-emerald-800 transition hover:border-emerald-400 hover:bg-emerald-50 disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {chat.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-8 rounded-2xl rounded-br-sm bg-emerald-600 px-3 py-2 text-sm whitespace-pre-wrap text-white">
              {m.text}
            </div>
          ) : (
            <div key={i} className="mr-4 rounded-2xl rounded-bl-sm border border-zinc-200 bg-white px-3 py-2 text-sm leading-relaxed text-zinc-800 shadow-sm">
              <HelperText text={m.text} />
            </div>
          ),
        )}
        {busy && (
          <div className="mr-4 flex w-fit gap-1 rounded-2xl rounded-bl-sm border border-zinc-200 bg-white px-3 py-3" role="status" aria-label="Helper is typing">
            {[0, 150, 300].map((d) => (
              <span key={d} className="size-1.5 animate-bounce rounded-full bg-emerald-500" style={{ animationDelay: `${d}ms` }} />
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        className="border-t border-zinc-200 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          ask(draft);
        }}
      >
        {error && <p role="alert" className="mb-2 text-xs text-red-600">{error}</p>}
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              ask(draft);
            }
          }}
          disabled={disabled || left <= 0}
          maxLength={MAX_QUESTION_CHARS}
          rows={3}
          aria-label="Ask the helper"
          placeholder={disabled ? "The helper is closed for this session." : left <= 0 ? "No questions left." : "Ask for a hint… (Enter to send)"}
          className="w-full resize-none rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-zinc-100"
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs text-zinc-500">
            {Math.max(0, left)} of {MAX_QUESTIONS} questions left
          </span>
          <button
            type="submit"
            disabled={off || !draft.trim()}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-40"
          >
            Ask
          </button>
        </div>
      </form>
    </section>
  );
}
