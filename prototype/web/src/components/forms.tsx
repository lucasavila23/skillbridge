"use client";

import { useActionState, useState } from "react";
import { reviewerDecision, reviewerLogin, submitSolution, type FormState } from "@/app/actions";
import { button, buttonGhost, input } from "./ui";

function ErrorLine({ state }: { state: FormState }) {
  return state.error ? (
    <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{state.error}</p>
  ) : null;
}

export function SubmitForm({ challengeId }: { challengeId: string }) {
  const [state, action, pending] = useActionState(submitSolution, {});
  const [files, setFiles] = useState<File[]>([]);
  const kb = Math.ceil(files.reduce((n, f) => n + f.size, 0) / 1000);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="challengeId" value={challengeId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Name</span>
          <input name="name" required defaultValue={state.name} className={input} autoComplete="name" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Email</span>
          <input name="email" type="email" required defaultValue={state.email} className={input} autoComplete="email" />
        </label>
      </div>
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Files</span>
        <input
          name="files"
          type="file"
          multiple
          required
          onChange={(e) => setFiles([...(e.target.files ?? [])])}
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-medium file:text-indigo-700"
        />
        <span className="block text-slate-500">
          Up to 5 plain-text code files plus one README.md, 100 KB in total.
          {files.length > 0 && ` Selected: ${files.length} file(s), ${kb} KB.`}
        </span>
      </label>
      <p className="text-xs text-slate-500">
        Your work is graded by AI against the rubric above. Do not include personal data or secrets in your files.
        You get two attempts per challenge.
      </p>
      <ErrorLine state={state} />
      <button className={button} disabled={pending}>
        {pending ? "Submitting and grading…" : "Submit for grading"}
      </button>
    </form>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(reviewerLogin, {});
  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Reviewer password</span>
        <input name="password" type="password" required className={input} autoComplete="current-password" />
      </label>
      <ErrorLine state={state} />
      <button className={button} disabled={pending}>Sign in</button>
    </form>
  );
}

export function ReviewForm({ id, feedbackDraft }: { id: string; feedbackDraft: string }) {
  const [state, action, pending] = useActionState(reviewerDecision, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Feedback shown on the certificate (edit the AI draft)</span>
        <textarea name="feedbackFinal" defaultValue={state.feedbackFinal ?? feedbackDraft} rows={7} className={input} required />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Your name (shown on the certificate)</span>
          <input name="reviewerName" required defaultValue={state.reviewerName} className={input} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Reason (required to reject)</span>
          <input name="reason" defaultValue={state.reason} className={input} />
        </label>
      </div>
      <ErrorLine state={state} />
      <div className="flex gap-3">
        <button name="decision" value="approve" className={button} disabled={pending}>Approve pass</button>
        <button name="decision" value="reject" className={buttonGhost} disabled={pending}>Reject</button>
      </div>
    </form>
  );
}

export function CopyLink({ path, label = "Copy link" }: { path: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={buttonGhost}
      onClick={async () => {
        await navigator.clipboard.writeText(new URL(path, location.origin).href);
        setDone(true);
        setTimeout(() => setDone(false), 2000);
      }}
    >
      {done ? "Copied" : label}
    </button>
  );
}
