import { describe, expect, it } from "vitest";
import { decode, encode, safeNext } from "./student-auth";

const me = { name: "Ada Lovelace", email: "ada@example.test" };

describe("student placeholder sign-in", () => {
  it("round-trips a signed cookie", () => {
    expect(decode(encode(me, "k"), "k")).toEqual(me);
  });
  it("rejects a tampered payload, signature, wrong secret or garbage", () => {
    const [p, sig] = encode(me, "k").split(".");
    const forged = Buffer.from(JSON.stringify({ ...me, email: "eve@example.test" })).toString("base64url");
    expect(decode(`${forged}.${sig}`, "k")).toBeNull();
    expect(decode(`${p}.${sig.slice(0, -2)}xx`, "k")).toBeNull();
    expect(decode(`${p}.${sig}`, "other")).toBeNull();
    expect(decode("garbage", "k")).toBeNull();
    expect(decode(undefined, "k")).toBeNull();
  });
  it("fails closed with no secret", () => {
    expect(() => encode(me, "")).toThrow();
    expect(decode(encode(me, "k"), "")).toBeNull();
  });
  it("only follows same-site relative next paths", () => {
    for (const bad of ["//evil.com", "https://evil.com", "/\\evil", "", undefined])
      expect(safeNext(bad)).toBe("/challenges");
    expect(safeNext("/challenges/csv-validator")).toBe("/challenges/csv-validator");
  });
});
