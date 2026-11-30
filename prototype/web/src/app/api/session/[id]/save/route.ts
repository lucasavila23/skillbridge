import { getStudent } from "@/lib/student-auth";
import { loadOwned, save } from "@/lib/session";

/** Autosave: current files + integrity events since the last save. 409 once the session is submitted. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const student = await getStudent();
  if (!student) return Response.json({ error: "Signed out." }, { status: 401 });
  const s = await loadOwned((await params).id, student.email);
  if (!s) return Response.json({ error: "Not found." }, { status: 404 });
  if (s.status !== "active") return Response.json({ status: "submitted", resultToken: s.resultToken }, { status: 409 });
  let body: { files?: unknown; events?: unknown; typedChars?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const r = await save(s, { files: body.files, events: body.events, typedChars: body.typedChars });
  if (!r.ok) return Response.json({ error: r.error }, { status: 400 });
  return Response.json({ status: "active", deadline: s.deadline });
}
