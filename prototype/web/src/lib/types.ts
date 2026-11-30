export type Criterion = {
  id: string;
  title: string;
  description: string;
  maxScore: number;
  minScore: number;
  mustPass: boolean;
};

export type Challenge = {
  id: string;
  version: string;
  title: string;
  companyStyle: string;
  role: string;
  timeEstimate: string;
  summary: string;
  brief: string[];
  deliverables: string[];
  rubric: Criterion[];
  passMark: number;
};

export type Score = { criterionId: string; score: number; reason: string };

export type Submission = {
  id: string;
  resultToken: string;
  challengeId: string;
  challengeVersion: string;
  name: string;
  email: string;
  files: { name: string; content: string }[];
  attempt: number;
  createdAt: Date;
  assessment: {
    status: "pending" | "done" | "unavailable";
    scores?: Score[];
    decision?: "pass" | "fail";
    feedbackDraft?: string;
    provider?: string;
    model?: string;
    promptVersion: string;
    error?: string;
    assessedAt?: Date;
  };
  review?: {
    status: "pending" | "approved" | "rejected";
    reviewerName?: string;
    reason?: string;
    feedbackFinal?: string;
    reviewedAt?: Date;
  };
  certification?: { choice: "certify" | "decline"; choseAt: Date };
  certificate?: { token: string; issuedAt: Date };
  /** Set when the work came from a live session. */
  session?: { id: string; summary: IntegritySummary };
};

// ---- live coding session ----
export type Files = { name: string; content: string }[];
/** t = epoch ms, reported by the student's browser. */
export type SessionEvent =
  | { t: number; type: "paste"; file: string; chars: number; lines: number }
  | { t: number; type: "tab-hidden" | "tab-visible" | "camera-off" | "camera-on" | "run" };
export type ChatMsg = { role: "user" | "helper"; text: string; t: number };
export type Snapshot = { t: number; files: Files };
export type LiveSession = {
  id: string; // also the secret in /session/[id]; only the owner (by email) can open it
  email: string;
  name: string;
  challengeId: string;
  startedAt: Date;
  deadline: Date;
  status: "active" | "submitted";
  files: Files;
  typedChars: number;
  events: SessionEvent[];
  chat: ChatMsg[];
  snapshots: Snapshot[];
  submittedAt?: Date;
  resultToken?: string;
};
export type IntegritySummary = {
  minutes: number;
  cameraOffMs: number;
  tabHiddenCount: number;
  tabHiddenMs: number;
  pastes: number;
  pastedChars: number;
  largestPasteLines: number;
  typedChars: number;
  helperQuestions: number;
  runs: number;
};
