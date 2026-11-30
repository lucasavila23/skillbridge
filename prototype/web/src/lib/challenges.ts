import type { Challenge } from "./types";
import csvValidator from "../../challenges/csv-validator.json";
import orderTotals from "../../challenges/order-totals.json";
import retentionSql from "../../challenges/retention-sql.json";
import signupForm from "../../challenges/signup-form.json";
import rateLimiter from "../../challenges/rate-limiter.json";
import nifValidator from "../../challenges/nif-validator.json";

// ponytail: static imports, add a file here per new challenge; Zod validation lands with task C1.
export const challenges: Challenge[] = [csvValidator, orderTotals, retentionSql, signupForm, rateLimiter, nifValidator];

export function getChallenge(id: string): Challenge | undefined {
  return challenges.find((c) => c.id === id);
}

export function totalMax(c: Challenge): number {
  return c.rubric.reduce((sum, r) => sum + r.maxScore, 0);
}

export const EXAMPLE_LABEL =
  "Example challenge written by the SkillBridge team, not supplied by a company.";
