"use client";
// PLACEHOLDER: replaced by the helper subagent.
import type { ChatMsg } from "@/lib/types";
export type HelperPanelProps = { sessionId: string; initialChat: ChatMsg[]; getFiles: () => { name: string; content: string }[]; disabled?: boolean };
export function HelperPanel(_: HelperPanelProps) {
  return <div>AI helper</div>;
}
