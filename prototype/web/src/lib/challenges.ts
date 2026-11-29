import type { Challenge } from "./types";
import csvValidator from "../../challenges/csv-validator.json";
import orderTotals from "../../challenges/order-totals.json";

// ponytail: static imports, add a file here per new challenge; Zod validation lands with task C1.
export const challenges: Challenge[] = [csvValidator, orderTotals];

export function getChallenge(id: string): Challenge | undefined {
  return challenges.find((c) => c.id === id);
}

export function totalMax(c: Challenge): number {
  return c.rubric.reduce((sum, r) => sum + r.maxScore, 0);
}

export const EXAMPLE_LABEL =
  "Example challenge written by the SkillBridge team, not supplied by a company.";
