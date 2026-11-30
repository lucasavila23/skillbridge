import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Session for a signed-in student account (email + password, see actions.ts). The cookie holds name and email, signed.
export const STUDENT_COOKIE = "sb_student";
export type Student = { name: string; email: string };

// Same rule as reviewer-auth: in production a missing SESSION_SECRET makes sign-in fail closed.
const secret = () => process.env.SESSION_SECRET || (process.env.NODE_ENV !== "production" ? "dev-secret" : "");

// "v2": cookies from the placeholder sign-in (no account behind them) no longer verify.
const mac = (payload: string, key: string) => createHmac("sha256", key).update(`student.v2.${payload}`).digest("base64url");

export function encode(s: Student, key: string) {
  if (!key) throw new Error("NO_SECRET");
  const payload = Buffer.from(JSON.stringify({ name: s.name, email: s.email })).toString("base64url");
  return `${payload}.${mac(payload, key)}`;
}

export function decode(value: string | undefined, key: string): Student | null {
  if (!value || !key) return null;
  const [payload, sig, extra] = value.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(mac(payload, key));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof s?.name === "string" && typeof s?.email === "string" ? { name: s.name, email: s.email } : null;
  } catch {
    return null;
  }
}

export const signStudent = (s: Student) => encode(s, secret());

export async function getStudent() {
  return decode((await cookies()).get(STUDENT_COOKIE)?.value, secret());
}

/** Only same-site relative paths; anything else (//host, /\host, https://…) falls back to the catalogue. */
export function safeNext(next: unknown) {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/challenges";
}
