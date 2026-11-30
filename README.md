# SkillBridge

Tech students solve short, real challenges set by SaaS, engineering and data
companies. Each result becomes a company-calibrated score with a verified
record of what each student contributed. Group G2, Rapid Prototyping with AI,
IE University.

**Live app:** https://skillbridge-jade-rho.vercel.app

**Presentation:** https://canva.link/cdxfw8tx4vdrdnr

**Start here:** [Venture Skeleton v0.1](evidence-log/venture-skeleton.md), the
whole venture logic on one page.

## Group Presentation II: final submission

| Link | Where |
|---|---|
| Repository | https://github.com/lucasavila23/skillbridge |
| `final` tag | https://github.com/lucasavila23/skillbridge/tree/final |
| Live build | https://skillbridge-jade-rho.vercel.app (footer and [`/api/health`](https://skillbridge-jade-rho.vercel.app/api/health) show the commit it runs) |
| Backup recording | [prototype/backups/2026-11-30-demo/](prototype/backups/2026-11-30-demo/) |
| Presentation | https://canva.link/cdxfw8tx4vdrdnr (live on 1 and 3 December 2026, Sessions 28 and 29) |

**Phase Evidence Pack**

| Claim | Proof |
|---|---|
| What works today, and what is unvalidated | [roadmap.md: Current behaviour](specs/roadmap.md#current-behaviour) |
| Constitution, build path, run and undo | [mission.md](specs/mission.md), [tech-stack.md](specs/tech-stack.md) |
| Sub-feature 1: submit and AI grading | [specs/2026-11-29-submit-and-ai-grading/](specs/2026-11-29-submit-and-ai-grading/) |
| Sub-feature 2: reviewer and certificate | [specs/2026-11-29-reviewer-and-certificate/](specs/2026-11-29-reviewer-and-certificate/) |
| Sub-feature 3: live coding session | [specs/2026-11-30-live-coding-session/](specs/2026-11-30-live-coding-session/) |
| Ground truth and scored runs | [ground-truth/README.md](prototype/web/ground-truth/README.md), [evals/](prototype/web/evals/) |
| User testing: round 1 (results), round 2 (planned) | [user-feedback.md](evidence-log/user-feedback.md) |
| Price, cost floor and metrics | [pricing-and-metrics.md](evidence-log/pricing-and-metrics.md) |
| AI cost per task (estimate) | [cost-benchmark.md](prototype/cost-benchmark.md) |
| Architecture overview (diagrams, data model, trust boundaries, failure modes) | [docs/architecture.md](docs/architecture.md) |
| 19 technical decisions and why | [docs/adr/](docs/adr/README.md) |
| CI (types, lint, tests, build on every PR) | [.github/workflows/ci.yml](.github/workflows/ci.yml) |
| Security | [security.md](specs/security.md) |
| Agent rules, briefs, lead and subagent use | [AGENTS.md](AGENTS.md), [briefs/](briefs/), [ai-usage-log.md](evidence-log/ai-usage-log.md) |
| App code, tests, how to run | [prototype/web/README.md](prototype/web/README.md) |

## Group Project I: where each item lives

| What to bring | File |
|---|---|
| 01 Working Backwards press release | [press-release.md](evidence-log/press-release.md) |
| 01 Venture Skeleton v0.1 | [venture-skeleton.md](evidence-log/venture-skeleton.md) |
| 02 Market evidence with a so what | [competitive analysis](evidence-log/market-research/competitive-analysis.md#v2-alternatives-challenge-and-assessment-platforms-2026-10-12), [Fermi estimate](evidence-log/market-research/README.md#v2-fermi-estimate-challenge-completers-in-madrid-2026-10-12), [deep research report](evidence-log/market-research/deep-research/reports/SkillBridge%20v2%20challenge%20market.md) |
| 02 Value curve | [value-curve.md](evidence-log/market-research/value-curve.md) |
| 03 ERRC grid and value innovation hypothesis | [ERRC.md](evidence-log/ERRC.md) |
| 04 User feedback on the highest-risk hypothesis | [latest recruiter comparison findings](evidence-log/validation/recruiter-comparison-findings-2026-10-26.md), [test CVs and materials audit](evidence-log/validation/recruiter-comparison-materials-2026-10-27.md), [claims changed by evidence](evidence-log/validation/claims-changed.md), [v2 interview findings](evidence-log/validation/v2-findings-2026-10-12.md), [one-on-ones](evidence-log/validation/one-on-one-interviews-2026-10-12.md) |
| Next test and decision rule | [experiment-card.md](evidence-log/experiment-card.md) |
| Players, hurdles and options | [stakeholder-map.md](evidence-log/stakeholder-map.md) |
| Challenge I and II feedback, and what we changed | [feedback-response.md](evidence-log/feedback-response.md) |
| AI use | [ai-usage-log.md](evidence-log/ai-usage-log.md) |
| Rough test and backup | [prototype v1](prototype/prototype-v1.html), [PDF](prototype/prototype-v1.pdf), [README](prototype/README.md) |

## Folders

- `downloads/`: the course's AI helper prompts.
- `evidence-log/`: opportunity, JTBD, personas, goals, assumptions, experiment
  card, ERRC, market research and real-user validation. `archive/` keeps the
  v1 (paid projects) evidence.
- `prototype/`: rough tests with dated backups.
- `tools/check_links.py`: run `python3 tools/check_links.py` to check every
  Markdown link and anchor.
