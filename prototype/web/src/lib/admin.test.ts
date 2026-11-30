import { describe, expect, it, vi } from "vitest";
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
import { readFileSync } from "node:fs";
import { isAdminEmail, matchSample } from "./admin";

describe("admin", () => {
  it("only listed emails are admins, case and spaces ignored", () => {
    expect(isAdminEmail("A@x.com", " a@x.com ,b@y.com")).toBe(true);
    expect(isAdminEmail("c@x.com", "a@x.com")).toBe(false);
    expect(isAdminEmail("a@x.com", "")).toBe(false);
    expect(isAdminEmail(undefined, "a@x.com")).toBe(false);
  });

  it("matches a labelled sample by code content, whatever the file name", () => {
    const l = { id: "s1", challengeId: "c", expected: "pass" as const, kind: "good", labelledBy: "x", checkedBy: "y" };
    const read = () => [{ name: "validate.py", content: "print(1)\n" }, { name: "README.md", content: "x" }];
    expect(matchSample([{ name: "main.py", content: "print(1)  \n\n" }, { name: "README.md", content: "other" }], [l], read)).toBe(l);
    expect(matchSample([{ name: "main.py", content: "print(2)" }], [l], read)).toBeNull();
  });

  it("tells csv-s04 and csv-s06 apart by README (same code)", () => {
    const f = (id: string, n: string) => ({ name: n, content: readFileSync(`ground-truth/csv-validator/${id}/${n}`, "utf8") });
    expect(matchSample([f("csv-s06", "validate.py"), f("csv-s06", "README.md")])?.id).toBe("csv-s06");
    expect(matchSample([f("csv-s04", "validate.py"), f("csv-s04", "README.md")])?.id).toBe("csv-s04");
  });
});
