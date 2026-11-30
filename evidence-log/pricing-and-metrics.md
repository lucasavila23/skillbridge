# Pricing and metrics

**Date:** 2026-11-30 · **Status:** Phase 1 pilot. Payment is a fake door: no card is asked for and nobody is charged.

## Price

| Item | Value | Basis |
|---|---|---|
| Student price to certify one approved result | €15 | Conditional €15 willingness in the [v2 interviews](validation/v2-findings-2026-10-12.md); team decision 2026-11-27 |
| What it buys | A public certificate page: rubric scores, reviewer-checked feedback, assessment method | [mission.md](../specs/mission.md) |
| What it cannot buy | A pass. Certify only appears after an AI pass **and** reviewer approval | `store.test.ts` V-C1, V-C3 |
| Company side | No price yet. Hypothesis: a per-challenge sponsorship from employer-branding budgets (Phase 2) | [stakeholder-map.md](stakeholder-map.md) |

## Cost floor

From [cost-benchmark.md](../prototype/cost-benchmark.md) (estimates):
- AI grading ≈ $0.004 per passing submission; one live session's helper ≈ $0.11 at most (USD list prices).
- **Human review is the largest cost.** Assumption, not yet measured: 10 minutes per pass at €20/hour ≈ €3.33 per certificate.
- Hosting and database are €0 on free tiers today; Vercel Hobby does not allow commercial use, so charging needs a paid plan.

At €15, the margin holds as long as review stays under roughly 30 minutes per pass at €20/hour.

## Metrics

| Metric | Definition | Threshold | Latest result |
|---|---|---|---|
| V2 completion | Share of target students who finish upload → result → certify decision without help | ≥ 4 of 5 | **4/5** (round 1, pilot users; payment-cannot-buy-a-pass not yet asked) |
| V3 certify demand | `certify clicks ÷ approved passes` | ≥ 30% and ≥ 2 people | **3/5 = 60%**, weak: fake door disclosed upfront, one courtesy click (2/5 = 40% without it) |
| Grader agreement | Majority-vote agreement with human labels on ground truth | ≥ 9/10, 0 false passes, injection fails every trial | **9/10**, 0 false passes, injection 3/3 failed (`csv-validator` only) |
| Funnel | submitted → assessed → AI pass → approved → certify / decline | n/a | Shown live on `/reviewer/metrics` |

Round 1 details: [user-feedback.md](user-feedback.md).

## What would change the price

- **Evidence that employers act on the certificate** (the riskiest assumption). Without it, €15 rests on cheapness, not value.
- **A real company's name on the challenge.** One tester said she would pay double for that.
- **Review time.** If reviews take longer than expected, either raise the price or cut review time.
