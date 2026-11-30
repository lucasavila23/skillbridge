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
    unread?: boolean;
  };
  certification?: { choice: "certify" | "decline"; choseAt: Date };
  certificate?: { token: string; issuedAt: Date };
};
