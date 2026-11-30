"use client";
// PLACEHOLDER: replaced by the workspace subagent.
import type { ChatMsg, Challenge, Files } from "@/lib/types";
export type WorkspaceProps = { sessionId: string; challenge: Challenge; files: Files; deadline: string; chat: ChatMsg[] };
export function Workspace(p: WorkspaceProps) {
  return <pre>{JSON.stringify({ id: p.sessionId, files: p.files.map((f) => f.name), deadline: p.deadline })}</pre>;
}
