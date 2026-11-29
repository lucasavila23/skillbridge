"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkSubmission } from "@/lib/submission-rules";
import * as store from "@/lib/store";
import { assess } from "@/lib/assessor";
import { getChallenge } from "@/lib/challenges";
import { COOKIE, passwordMatches, requireReviewer, sessionValue } from "@/lib/reviewer-auth";

export type FormState = {
  error?: string;
  name?: string;
  email?: string;
  reviewerName?: string;
  reason?: string;
  feedbackFinal?: string;
};

export async function submitSolution(_: FormState, form: FormData): Promise<FormState> {
  const challengeId = String(form.get("challengeId") ?? "");
  const name = String(form.get("name") ?? "");
  const email = String(form.get("email") ?? "");
  const uploads = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const raw = await Promise.all(
    uploads.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })),
  );

  const checked = checkSubmission(name, email, raw);
  if (!checked.ok) return { error: checked.error, name, email };

  let token: string;
  try {
    const s = await store.createSubmission({ challengeId, name, email, files: checked.files });
    token = s.resultToken;
    await store.saveAssessment(s.id, await assess(getChallenge(challengeId)!, s.files));
  } catch (e) {
    if (e instanceof Error && e.message === "ATTEMPT_LIMIT")
      return { error: "You have used both attempts for this challenge.", name, email };
    return { error: "Could not save your submission. Try again.", name, email };
  }
  redirect(`/r/${token}`);
}

export async function retryAssessment(form: FormData) {
  const token = String(form.get("token"));
  const s = await store.getByResultToken(token);
  const c = s && getChallenge(s.challengeId);
  // A retry re-grades the same files and never uses up an attempt.
  if (s && c && s.assessment.status === "unavailable") await store.saveAssessment(s.id, await assess(c, s.files));
  revalidatePath(`/r/${token}`);
}

export async function chooseCertification(form: FormData) {
  const token = String(form.get("token"));
  const choice = form.get("choice") === "certify" ? "certify" : "decline";
  try {
    await store.chooseCertification(token, choice);
  } catch {
    // Not eligible or already chosen: the page re-renders with the true state.
  }
  revalidatePath(`/r/${token}`);
}

export async function reviewerLogin(_: FormState, form: FormData): Promise<FormState> {
  if (!passwordMatches(String(form.get("password") ?? ""))) {
    // ponytail: per-request delay only slows serial guessing; add a per-IP counter in the DB if the pilot is attacked.
    await new Promise((r) => setTimeout(r, 1500));
    return { error: "Wrong password." };
  }
  (await cookies()).set(COOKIE, sessionValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
  redirect("/reviewer");
}

export async function reviewerLogout() {
  (await cookies()).delete(COOKIE);
  redirect("/reviewer/login");
}

export async function reviewerDecision(_: FormState, form: FormData): Promise<FormState> {
  await requireReviewer();
  const id = String(form.get("id"));
  const action = form.get("decision") === "approve" ? "approve" : "reject";
  const reviewerName = String(form.get("reviewerName") ?? "").trim();
  const reason = String(form.get("reason") ?? "");
  const feedbackFinal = String(form.get("feedbackFinal") ?? "");
  // Returned with every error so React's form reset keeps the reviewer's edits.
  const keep = { reviewerName, reason, feedbackFinal };
  if (!reviewerName) return { error: "Enter your name as reviewer.", ...keep };
  try {
    await store.decideReview(id, { action, reviewerName, reason, feedbackFinal });
  } catch (e) {
    if (e instanceof Error && e.message === "REASON_REQUIRED") return { error: "Give a reason for rejecting.", ...keep };
    return { error: "This submission can no longer be reviewed." };
  }
  revalidatePath("/reviewer");
  redirect("/reviewer");
}
