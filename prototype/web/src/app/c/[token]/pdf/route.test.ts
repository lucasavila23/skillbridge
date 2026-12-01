import { describe, expect, it, vi } from "vitest";
import { writeFileSync } from "node:fs";

const sub = {
  name: "Ana <script>", challengeId: "csv-validator", session: { id: "x" },
  assessment: { scores: [{ criterionId: "correctness", score: 4 }, { criterionId: "explanation", score: 3 }] },
  review: { status: "approved", reviewerName: "SkillBridge team (demo)" },
  certificate: { token: "t1", issuedAt: new Date("2026-12-01") },
};
vi.mock("@/lib/store", () => ({ getByCertToken: async (t: string) => (t === "t1" ? sub : undefined) }));
import { GET } from "./route";

const call = (token: string) => GET(new Request(`https://sb.test/c/${token}/pdf`), { params: Promise.resolve({ token }) });

describe("certificate PDF page", () => {
  it("404s for an unknown token", async () => expect((await call("nope")).status).toBe(404));

  it("fills the certificate and escapes the student's name", async () => {
    const html = await (await call("t1")).text();
    expect(html).toContain("Ana &#60;script&#62;");
    expect(html).not.toContain("Ana <script>");
    expect(html).toContain("sb.test/c/t1");
    if (process.env.CERT_OUT) writeFileSync(process.env.CERT_OUT, html);
  });
});
