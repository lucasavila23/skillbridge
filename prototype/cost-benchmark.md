# Cost benchmark

**Date:** 2026-11-30 · **Model:** `gemini-3.5-flash-lite` (Google AI Studio, paid tier) · **Prompt:** `assessor-v2` · **Status:** estimate. The eval runner does not yet log tokens, cost or time per call, so the numbers below come from prompt sizes and published rates, not from the bill.

## What was measured

| Item | Value | Source |
|---|---|---|
| Cases | 10 human-labelled `csv-validator` samples, 3 repeats each = 30 grading calls | [evals/runs/2026-11-30-19-07.json](web/evals/runs/2026-11-30-19-07.json) |
| Fixed settings | Same prompt, model, temperature 0, same code for all cases | same run file |
| Quality | 9/10 agree with human labels, 0 false passes, injection failed 3/3, 0 unavailable | same run file |
| Grading prompt size | 2,208–5,074 characters, average 3,656 (≈ 900 input tokens at ~4 characters per token) | `buildPrompt()` run locally over the 10 samples |
| Rates | $0.30 per 1M input tokens, $2.50 per 1M output tokens (thinking tokens count as output) | Google's published Gemini API price, as reported on 17 Oct 2026 |

Not measured: actual input/output tokens, thinking tokens, retries, elapsed time per call.

## Estimated running cost

| Task | Assumption | Estimated cost |
|---|---|---|
| One graded submission | ~900 input + ~500 output tokens (4 scores with reasons + 120–250 words of feedback), 1 call | ≈ $0.0015 |
| The 30-call ground-truth run | 30 × the above | ≈ $0.046 |
| One live session, worst case | 30 helper questions × (up to ~7,500 input tokens of files + 600 output) | ≈ $0.11 |
| **Cost per successful task** | Total spend ÷ trials that passed: ≈ $0.046 ÷ 12 passing trials (of 30) in the eval run | ≈ $0.004 per pass |

The ground-truth set is deliberately full of failing samples (5 of 10 are expected to fail), so cost per pass on real traffic, where more submissions should pass, would be lower. Either way it is under one cent.

## Operations and full delivery

| Cost | Today | Note |
|---|---|---|
| Hosting | Vercel Hobby, €0 | Hobby is for personal, non-commercial use only; a paid plan is needed before charging anyone |
| Database | MongoDB Atlas free tier, €0 | |
| Human review | Assumption, not yet measured: 10 minutes per pass × €20/hour | ≈ €3.33 per certificate. **This is the largest cost**, far above the AI cost. Timing real reviews is a next step |
| Full delivery (price floor) | AI under €0.01 + review ≈ €3.33 (assumed) + hosting €0 today ≈ €3.35 per certificate | €15 covers this as long as review stays under about 30 minutes per pass at €20/hour |

Development cost (coding-agent use, developer time) is tracked separately in [ai-usage-log.md](../evidence-log/ai-usage-log.md).

## Cost-reduction levers already in place

- **Right model per job:** the cheapest Flash-Lite model for grading, with a fixed JSON schema.
- **Send less:** helper context capped at 30,000 characters; 600 output tokens per helper reply.
- **Set limits:** 2 attempts per email per challenge; 30 helper questions per session; no Google Cloud budget alert yet (recommended: €10 per month on the project that holds the Gemini key).

## Next steps (honest gap)

1. Log `usageMetadata` (input, output and thinking tokens), elapsed time and a task ID for every Gemini call, retries included.
2. Rerun the ground-truth set and replace these estimates with measured numbers; check the total against the AI Studio usage page.
3. Run the same 10 cases on a second model to choose the lowest-cost setup that still meets 9/10 with 0 false passes.
