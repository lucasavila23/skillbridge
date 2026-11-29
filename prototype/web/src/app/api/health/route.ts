import { collection } from "@/lib/db";
import { PROMPT_VERSION, pickCaller, geminiCall } from "@/lib/assessor";

export const dynamic = "force-dynamic";

/** Deployment check (task B3): is the database reachable and which grader runs? */
export async function GET() {
  let db = process.env.MONGODB_URI ? "down" : "memory";
  if (process.env.MONGODB_URI) {
    try {
      await (await collection(() => [])).countDocuments({});
      db = "up";
    } catch {}
  }
  const caller = pickCaller();
  return Response.json({
    ok: db !== "down" && caller !== null,
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
    db,
    grader: caller === geminiCall ? `gemini:${process.env.GEMINI_MODEL || "gemini-2.5-flash"}` : caller ? "demo" : "none",
    promptVersion: PROMPT_VERSION,
  });
}
