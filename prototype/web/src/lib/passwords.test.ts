import { describe, expect, it } from "vitest";
import { DUMMY_HASH, hashPassword, passwordOk, verifyPassword } from "./passwords";
import { users } from "./db";

describe("student passwords", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const h = await hashPassword("correct horse 1");
    expect(h).not.toContain("correct horse");
    expect(await verifyPassword("correct horse 1", h)).toBe(true);
    expect(await verifyPassword("correct horse 2", h)).toBe(false);
  });
  it("salts: the same password hashes differently each time", async () => {
    expect(await hashPassword("same-password")).not.toBe(await hashPassword("same-password"));
  });
  it("rejects malformed stored hashes and never matches the dummy", async () => {
    expect(await verifyPassword("x", "")).toBe(false);
    expect(await verifyPassword("x", "md5$abc$def")).toBe(false);
    expect(await verifyPassword("anything", DUMMY_HASH)).toBe(false);
  });
  it("enforces the length rule", () => {
    expect(passwordOk("short")).toBe(false);
    expect(passwordOk("long enough")).toBe(true);
  });
});

describe("user accounts (memory store)", () => {
  it("one account per email", async () => {
    const u = await users();
    const base = { _id: "u1", email: "dup@example.test", name: "A", passwordHash: "h", createdAt: new Date() };
    await u.insert(base);
    await expect(u.insert({ ...base, _id: "u2" })).rejects.toThrow("EMAIL_TAKEN");
    expect((await u.findByEmail("dup@example.test"))?._id).toBe("u1");
  });
});
