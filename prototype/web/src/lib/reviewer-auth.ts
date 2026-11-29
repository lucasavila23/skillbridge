import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const COOKIE = "sb_reviewer";
const DEV = process.env.NODE_ENV !== "production";

// In production both env vars are required; missing ones make login impossible, never open.
const password = () => process.env.REVIEWER_PASSWORD || (DEV ? "dev-reviewer" : "");
const secret = () => process.env.SESSION_SECRET || (DEV ? "dev-secret" : "");

const sha = (s: string) => createHash("sha256").update(s).digest();

export function passwordMatches(input: string) {
  const p = password();
  return p !== "" && timingSafeEqual(sha(input), sha(p));
}

// ponytail: one fixed session value per secret; rotate SESSION_SECRET to log everyone out.
export const sessionValue = () => createHmac("sha256", secret()).update("reviewer").digest("base64url");

export async function isReviewer() {
  const v = (await cookies()).get(COOKIE)?.value;
  return !!v && secret() !== "" && timingSafeEqual(sha(v), sha(sessionValue()));
}

/** V-C4: every reviewer page and action calls this first. */
export async function requireReviewer() {
  if (!(await isReviewer())) redirect("/reviewer/login");
}
