"use client";

import { startTransition, useActionState, useState } from "react";
import { checkSubmission } from "@/lib/submission-rules";
import { reviewerDecision, reviewerLogin, studentLogin, studentSignup, submitSolution, updateProfile, type FormState } from "@/app/actions";
import { button, buttonGhost, input } from "./ui";

function ErrorLine({ state }: { state: FormState }) {
  return state.error ? (
    <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{state.error}</p>
  ) : null;
}

export function SubmitForm({ challengeId, student }: { challengeId: string; student: { name: string; email: string } }) {
  const [state, action, pending] = useActionState(submitSolution, {});
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string>();
  const kb = Math.ceil(files.reduce((n, f) => n + f.size, 0) / 1000);

  async function pick(list: File[]) {
    setFiles(list);
    if (!list.length) return setFileError(undefined);
    // Same rules as the server (which still checks), so a bad file is caught before uploading.
    const raw = await Promise.all(list.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })));
    const r = checkSubmission("x", "x@example.test", raw);
    setFileError(r.ok ? undefined : r.error);
  }

  return (
    <form
      // onSubmit instead of action={...}: React would otherwise clear every field, files included, after an error.
      onSubmit={(e) => {
        e.preventDefault();
        if (fileError) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-4"
    >
      <input type="hidden" name="challengeId" value={challengeId} />
      <p className="text-sm text-slate-600">
        Submitting as <span className="font-medium text-slate-900">{student.name}</span>{" "}
        <span className="break-all">({student.email})</span>
      </p>
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Files</span>
        <input
          name="files"
          type="file"
          multiple
          required
          onChange={(e) => pick([...(e.target.files ?? [])])}
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:font-medium file:text-emerald-700"
        />
        <span className="block text-slate-500">
          Up to 5 plain-text code files plus one README.md, 100 KB in total. Select them all at once.
        </span>
      </label>
      {files.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
          {files.map((f) => (
            <li key={f.name} className="flex justify-between px-3 py-1.5">
              <span className="font-mono">{f.name}</span>
              <span className="text-slate-500">{Math.max(1, Math.ceil(f.size / 1000))} KB</span>
            </li>
          ))}
          <li className="flex justify-between px-3 py-1.5 text-slate-500">
            <span>{files.length} file(s)</span>
            <span>{kb} KB of 100</span>
          </li>
        </ul>
      )}
      {fileError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{fileError}</p>}
      <p className="text-xs text-slate-500">
        Your work is graded by AI against the rubric above. Do not include personal data or secrets in your files.
        You get two attempts per challenge.
      </p>
      <ErrorLine state={state} />
      <button className={button} disabled={pending || !!fileError}>
        {pending ? "Submitting and grading… (up to a minute)" : "Submit for grading"}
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

export function StudentAuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [state, action, pending] = useActionState(mode === "signup" ? studentSignup : studentLogin, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      {mode === "signup" && (
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Full name (shown on your certificate)</span>
          <input name="name" required defaultValue={state.name} className={input} autoComplete="name" />
        </label>
      )}
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Email</span>
        <input name="email" type="email" required defaultValue={state.email} className={input} autoComplete="email" />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-medium">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={mode === "signup" ? 8 : undefined}
          className={input}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          aria-describedby={mode === "signup" ? "pw-hint" : undefined}
        />
        {mode === "signup" && <span id="pw-hint" className="block text-xs text-slate-500">At least 8 characters.</span>}
      </label>
      <ErrorLine state={state} />
      <button className={`${button} w-full`} disabled={pending}>{mode === "signup" ? "Create account" : "Sign in"}</button>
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

type ProfileValues = { name: string; headline?: string; location?: string; github?: string; linkedin?: string; website?: string; isPublic?: boolean };

export function ProfileForm({ values }: { values: ProfileValues }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  const field = (name: keyof ProfileValues, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <input name={name} defaultValue={values[name] as string | undefined} className={input} {...props} />
    </label>
  );
  return (
    <form action={action} className="space-y-5">
      {field("name", "Full name (shown on new certificates)", { required: true, maxLength: 100, autoComplete: "name" })}
      {field("headline", "Headline", { maxLength: 120, placeholder: "Final-year CS student · backend and data" })}
      {field("location", "Location", { maxLength: 80, placeholder: "Madrid, Spain", autoComplete: "address-level2" })}
      <div className="grid gap-5 sm:grid-cols-2">
        {field("github", "GitHub", { placeholder: "github.com/yourname", inputMode: "url" })}
        {field("linkedin", "LinkedIn", { placeholder: "linkedin.com/in/yourname", inputMode: "url" })}
      </div>
      {field("website", "Website or portfolio", { placeholder: "yourname.dev", inputMode: "url" })}
      <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
        <input type="checkbox" name="isPublic" defaultChecked={values.isPublic} className="mt-0.5 size-4 accent-emerald-600" />
        <span>
          <span className="font-medium">Public profile</span>
          <span className="block text-slate-600">
            Anyone with the link sees your name, headline, links and the certificates you have earned. Never your email, scores of attempts that didn&apos;t pass, or your files.
          </span>
        </span>
      </label>
      <ErrorLine state={state} />
      <button className={button} disabled={pending}>{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}
