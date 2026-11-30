import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Fake the Next.js request cookie and redirect so the auth helpers run outside a request.
let cookieValue: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookieValue === undefined ? undefined : { value: cookieValue }) }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));

// Re-import after changing env vars: the module reads NODE_ENV when it loads.
async function load(env: Record<string, string>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import("./reviewer-auth");
}

beforeEach(() => {
  cookieValue = undefined;
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("V-C4: reviewer actions need the password", () => {
  const env = { NODE_ENV: "production", REVIEWER_PASSWORD: "correct horse battery", SESSION_SECRET: "s3cret" };

  it("accepts the right password and refuses a wrong or empty one", async () => {
    const auth = await load(env);
    expect(auth.passwordMatches("correct horse battery")).toBe(true);
    expect(auth.passwordMatches("correct horse")).toBe(false);
    expect(auth.passwordMatches("")).toBe(false);
  });

  it("redirects to login without a cookie", async () => {
    const auth = await load(env);
    await expect(auth.requireReviewer()).rejects.toThrow("REDIRECT /reviewer/login");
  });

  it("redirects with a forged cookie", async () => {
    const auth = await load(env);
    cookieValue = "forged-value";
    await expect(auth.requireReviewer()).rejects.toThrow("REDIRECT /reviewer/login");
  });

  it("lets a valid signed session through", async () => {
    const auth = await load(env);
    cookieValue = auth.sessionValue();
    await expect(auth.requireReviewer()).resolves.toBeUndefined();
  });

  it("a session signed with a different secret is refused", async () => {
    const old = await load({ ...env, SESSION_SECRET: "old-secret" });
    cookieValue = old.sessionValue();
    const auth = await load(env);
    expect(await auth.isReviewer()).toBe(false);
  });

  it("fails closed in production when the env vars are missing", async () => {
    const auth = await load({ NODE_ENV: "production", REVIEWER_PASSWORD: "", SESSION_SECRET: "" });
    expect(auth.passwordMatches("")).toBe(false);
    expect(auth.passwordMatches("dev-reviewer")).toBe(false);
    cookieValue = auth.sessionValue();
    expect(await auth.isReviewer()).toBe(false);
  });
});
