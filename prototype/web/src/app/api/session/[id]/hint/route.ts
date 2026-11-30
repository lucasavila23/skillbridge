import { getStudent } from "@/lib/student-auth";
import { loadOwned } from "@/lib/session";
import { getChallenge } from "@/lib/challenges";
import { sessions } from "@/lib/db";
import { askHelper, questionError } from "@/lib/helper";

/** AI helper: hints, not answers. Both the question and the reply are saved to the session chat. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const student = await getStudent();
  if (!student) return Response.json({ error: "Signed out." }, { status: 401 });
  const s = await loadOwned((await params).id, student.email);
  if (!s) return Response.json({ error: "Not found." }, { status: 404 });
  if (s.status !== "active") return Response.json({ error: "This session is already submitted." }, { status: 409 });
  let body: { question?: unknown; files?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const bad = questionError(question, s.chat);
  if (bad) return Response.json({ error: bad.error }, { status: bad.status });
  const sent = Array.isArray(body.files)
    ? body.files.slice(0, 10).map((f) => ({ name: String(f?.name ?? "").slice(0, 100), content: String(f?.content ?? "") }))
    : [];
  const challenge = getChallenge(s.challengeId);
  if (!challenge) return Response.json({ error: "Not found." }, { status: 404 });

  let reply: string;
  try {
    reply = await askHelper(challenge, sent.length ? sent : s.files, s.chat, question);
  } catch {
    return Response.json({ error: "The helper is unavailable right now." }, { status: 502 });
  }
  const t = Date.now();
  const ok = await (await sessions()).pushChat(s.id, [
    { role: "user", text: question, t },
    { role: "helper", text: reply, t: t + 1 },
  ]);
  if (!ok) return Response.json({ error: "This session is already submitted." }, { status: 409 });
  return Response.json({ reply });
}
