import { notFound, redirect } from "next/navigation";
import { getStudent } from "@/lib/student-auth";
import { getChallenge } from "@/lib/challenges";
import { loadOwned } from "@/lib/session";
import { Workspace } from "@/components/session/Workspace";

export const metadata = { title: "Live session · SkillBridge", robots: { index: false } };
// Submitting grades the work in this request.
export const maxDuration = 60;

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await getStudent();
  if (!student) redirect(`/login?next=/session/${id}`);
  const s = await loadOwned(id, student.email);
  const c = s && getChallenge(s.challengeId);
  if (!s || !c) notFound();
  if (s.status === "submitted") redirect(`/r/${s.resultToken}`);
  return (
    <Workspace
      sessionId={s.id}
      challenge={c}
      files={s.files}
      deadline={new Date(s.deadline).toISOString()}
      chat={s.chat}
    />
  );
}
