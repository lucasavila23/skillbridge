"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkSubmission, EMAIL } from "@/lib/submission-rules";
import * as store from "@/lib/store";
import { assess } from "@/lib/assessor";
import { getChallenge } from "@/lib/challenges";
import { COOKIE, passwordMatches, requireReviewer, sessionValue } from "@/lib/reviewer-auth";
import { getStudent, safeNext, signStudent, STUDENT_COOKIE } from "@/lib/student-auth";
import { users } from "@/lib/db";
import { DUMMY_HASH, hashPassword, PASSWORD_RULE, passwordOk, verifyPassword } from "@/lib/passwords";
import { newToken } from "@/lib/store";
import { cleanProfile } from "@/lib/profile";
import { attemptsUsed, finish, loadOwned, save as saveSession, startOrResume } from "@/lib/session";

export type FormState = {
  error?: string;
  name?: string;
  email?: string;
  reviewerName?: string;
  reason?: string;
  feedbackFinal?: string;
};

export async function submitSolution(_: FormState, form: FormData): Promise<FormState> {
  const student = await getStudent();
  if (!student) return { error: "Sign in to submit your solution." };
  // Name and email come only from the session; form fields are ignored.
  const { name, email } = student;
  const challengeId = String(form.get("challengeId") ?? "");
  const uploads = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const raw = await Promise.all(
    uploads.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })),
  );

  const checked = checkSubmission(name, email, raw);
  if (!checked.ok) return { error: checked.error };
  // An open live session already holds an attempt; uploading too would let its auto-submit exceed the limit.
  if ((await attemptsUsed(email, challengeId)) >= store.MAX_ATTEMPTS)
    return { error: "You have used both attempts for this challenge (an open live session counts as one)." };

  let token: string;
  try {
    const s = await store.createSubmission({ challengeId, name, email, files: checked.files });
    token = s.resultToken;
    await store.saveAssessment(s.id, await assess(getChallenge(challengeId)!, s.files));
  } catch (e) {
    if (e instanceof Error && e.message === "ATTEMPT_LIMIT")
      return { error: "You have used both attempts for this challenge." };
    return { error: "Could not save your submission. Try again." };
  }
  redirect(`/r/${token}`);
}

/** Sets the signed session cookie; returns an error message if the server has no SESSION_SECRET. */
async function startSession(name: string, email: string): Promise<string | null> {
  let value: string;
  try {
    value = signStudent({ name, email });
  } catch {
    return "Sign-in is not configured on this server.";
  }
  (await cookies()).set(STUDENT_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  return null;
}

export async function studentSignup(_: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") ?? "").trim();
  const email = store.normaliseEmail(String(form.get("email") ?? ""));
  const password = String(form.get("password") ?? "");
  if (!name) return { error: "Enter your name.", name, email };
  if (!EMAIL.test(email)) return { error: "Enter a valid email.", name, email };
  // Keeps the cookie well under the browser's 4 KB limit.
  if (name.length > 100 || email.length > 254) return { error: "Name or email is too long.", name, email };
  if (!passwordOk(password)) return { error: PASSWORD_RULE, name, email };
  try {
    await (await users()).insert({ _id: newToken(), email, name, passwordHash: await hashPassword(password), createdAt: new Date() });
  } catch (e) {
    if (e instanceof Error && e.message === "EMAIL_TAKEN")
      return { error: "An account with this email already exists. Sign in instead.", name, email };
    return { error: "Could not create your account. Try again.", name, email };
  }
  const err = await startSession(name, email);
  if (err) return { error: err, name, email };
  redirect(safeNext(form.get("next")));
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const student = await getStudent();
  if (!student) redirect("/login?next=/me/edit");
  const raw = Object.fromEntries(["name", "headline", "location", "github", "linkedin", "website", "isPublic"].map((k) => [k, String(form.get(k) ?? "")]));
  const c = cleanProfile(raw);
  if (!c.ok) return { error: c.error };
  try {
    const u = await users();
    const me = await u.findByEmail(student.email);
    if (!me) return { error: "Your account was not found. Sign in again." };
    // The public link id is created the first time the profile is made public and then kept, so shared links keep working.
    await u.update(student.email, { name: c.name, ...c.fields, ...(c.fields.isPublic && !me.publicId ? { publicId: newToken().slice(0, 12) } : {}) });
  } catch {
    return { error: "Could not save your profile. Try again." };
  }
  if (c.name !== student.name) {
    const err = await startSession(c.name, student.email);
    if (err) return { error: err };
  }
  redirect("/me?saved=1");
}

export async function studentLogin(_: FormState, form: FormData): Promise<FormState> {
  const email = store.normaliseEmail(String(form.get("email") ?? ""));
  const password = String(form.get("password") ?? "");
  let user;
  try {
    user = await (await users()).findByEmail(email);
  } catch {
    return { error: "Could not sign you in. Try again.", email };
  }
  // Always run one hash check, so an unknown email takes as long as a wrong password.
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    await new Promise((r) => setTimeout(r, 1500)); // slows down password guessing
    return { error: "Email or password is wrong.", email };
  }
  const err = await startSession(user.name, user.email);
  if (err) return { error: err, email };
  redirect(safeNext(form.get("next")));
}

export async function studentLogout() {
  (await cookies()).delete(STUDENT_COOKIE);
  redirect("/");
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

// ---- live session ----
export async function startLiveSession(_: FormState, form: FormData): Promise<FormState> {
  const challengeId = String(form.get("challengeId") ?? "");
  const student = await getStudent();
  if (!student) redirect(`/login?next=/challenges/${encodeURIComponent(challengeId)}`);
  let r;
  try {
    r = await startOrResume(student, challengeId);
  } catch {
    return { error: "Could not start the session. Try again." };
  }
  if (!r.ok) return { error: r.error };
  redirect(`/session/${r.id}`);
}

/** Submit before time runs out. Saves the files sent with it first, so the last keystrokes count. */
export async function submitLiveSession(id: string, files: { name: string; content: string }[]): Promise<FormState> {
  const student = await getStudent();
  if (!student) return { error: "You were signed out. Sign in again; your work is saved." };
  let token: string;
  try {
    const s = await loadOwned(id, student.email);
    if (!s) return { error: "Session not found." };
    if (s.status === "active") {
      const saved = await saveSession(s, { files, events: [], typedChars: 0 });
      if (!saved.ok) return { error: saved.error };
      const r = await finish({ ...s, files: files.map((f) => ({ name: f.name, content: f.content })) });
      if ("error" in r) return { error: r.error };
      token = r.resultToken;
    } else token = s.resultToken!;
  } catch {
    return { error: "Could not submit. Your work is saved; try again." };
  }
  redirect(`/r/${token}`);
}
