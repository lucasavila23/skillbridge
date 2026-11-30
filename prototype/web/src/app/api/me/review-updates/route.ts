import { getStudent } from "@/lib/student-auth";
import { countUnreadReviews } from "@/lib/store";

export async function GET() {
  const student = await getStudent();
  const headers = { "Cache-Control": "private, no-store" };
  if (!student) return new Response(null, { status: 401, headers });
  return Response.json({ unread: await countUnreadReviews(student.email) }, { headers });
}
