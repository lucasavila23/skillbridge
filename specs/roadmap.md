# Roadmap

Version 0.6, 2026-11-11. Status: preliminary; phases, proposed thresholds and team self-review recorded; open decisions and final review pending

## Current behaviour

- Nothing built yet for the application described by this constitution.

The repository contains an earlier illustrative prototype. It does not establish that this new journey works. The phases describe planned behaviour; add a present-tense behaviour here only after its named validation passes.

## Phase 1: Complete student-to-recruiter demonstration (detailed)

Goal: Follow a tech student seeking their first internship from discovering a job-linked challenge through sharing a certification evidence bundle and seeing a recruiter compare it with the same candidate's CV. Demonstrate the whole journey immediately using prepared examples for work and external responses. [Team decision: constitution discussion]

Tests: The intended business hypothesis is that SkillBridge can turn a student's work into proof valuable enough to pay for and credible enough for a recruiter to use. It combines willingness to pay and recruiter credibility in the [riskiest assumption](../evidence-log/assumptions.md#riskiest-assumption). The initial demonstration assumes successful completion and responses; those simulated outcomes cannot establish either half of the hypothesis. [Team decision: hypothesis and demo scope; Missing: behavioural validation]

Features: Candidate behaviours below capture the team's chosen journey; implementation details belong in the later feature specification. [Team decision]

1. Enter the platform, access its pages and see the job-linked challenge feed. The exact page inventory remains TBD.
2. Search or browse postings and select a challenge with its full details.
3. Participate individually or with a small team, using a SkillBridge brief, rubric and published passing requirements approved by an engineer. Use prepared example work to represent completion in the demo; actual engineer approval remains to be obtained or explicitly labelled as illustrative.
4. Submit work and a personal contribution record. Show the engineer authorship check and private pass/fail result. The chosen walkthrough can follow a passing example; passing remains conditional, and team success does not automatically certify every member.
5. After passing and authorship confirmation, choose whether to pay €15 for certification. Demonstrate the payment choice with a simulation; payment cannot change eligibility or buy a pass.
6. Receive and optionally share the bundle: work artifact, rubric breakdown, individual contribution, named reviewer and specific engineer-written feedback. Prepared sample artifacts, reviewer details and feedback remain labelled as examples. Results stay private until shared.
7. Show a qualified recruiter inspecting that bundle alongside the same candidate's CV and recording whether it changes or supports shortlisting. A prepared recruiter response demonstrates this step; it is not an interview result or hiring outcome.

### Demonstration boundary

The application should let someone move through the whole journey, while prepared work, review, payment and recruiter responses avoid waiting for external activity. Keep the example data visibly distinct from real participant records so students can identify the simulated outcomes. The happy-path assumption applies to the demonstration, not to every student's eventual result. [Team decision: immediate whole-journey demo and understanding requirement]

Individual/team leaderboards remain an intended direction in the [mission](mission.md). The team identified them as an unscoped feature: their purpose and phase must be defined before implementation, including scoring fairness across different challenges, visibility and consent. Sharing an individual evidence bundle does not by itself require rankings. [Missing: scope and phase placement]

Validation: **Complete evidence walkthrough** — proposed minimum: at least **4 of 5 target students** must each complete the prepared demonstration, including sharing the evidence bundle and seeing the recorded recruiter comparison, without facilitator intervention or blocking errors. Each of those students must also explain that payment cannot buy a pass and identify which outcomes are simulated. This checks usability and understanding; actual purchase conversion remains untested. [Team decision: proposed minimum, not a test result]

This would check whether the journey works and is understandable. Real completion, reliable authorship checks, actual €15 payments and qualified recruiters' own judgments remain unmeasured by this demo. Even a real recruiter's stated shortlisting judgment would not establish an actual hiring effect. [Missing: business evidence]

## Later phases (outline)

- **Phase 2: Portfolio across multiple challenges.** Students choose from a small set of challenges, participate again, submit their individual contribution, receive reviewed feedback and collect verified results on a profile they control. Engineers review submissions and issue results consistently. Tests whether students return and whether review quality can be maintained at a workable cost. [Team decision: constitution discussion] **Validation — Second real challenge completed:** proposed minimum: at least **3 of the original 10 students** complete a second real challenge within **30 days of it becoming available** and receive an individually reviewed outcome. Every certified result includes engineer-written feedback and appears on a profile the student controls. The 30 days are a measurement window, not a delivery deadline. [Team decision: proposed minimum, not a test result] Acceptable review cost and a check of review consistency remain open; meeting the repeat-participation minimum alone cannot establish those. [Missing]
- **Phase 3: Evidence used in real hiring.** Students apply to relevant opportunities with selected verified work. Employers set challenges for specific roles, inspect candidates' evidence, shortlist them and invite them to interviews; students receive application outcomes. Tests whether the evidence affects actual hiring decisions and whether employers pay and return. [Team decision: constitution discussion] **Validation — Evidence-informed interview invitation:** proposed minimum: **one documented interview invitation for a real candidate and vacancy** after the employer reviews the student's shared evidence. Record how the evidence informed the decision and communicate the outcome to the student. [Team decision: proposed minimum, not a test result] This establishes an observed instance of hiring use, not causal hiring uplift. Employer payment and repeat participation need separate targets. [Missing]

Phase 3 challenge ownership: the earlier [mission decision](mission.md#promise) keeps requirements, the assessment rubric and certification under SkillBridge. Interpreting employers "setting challenges" as providing role-specific needs or proposing briefs for SkillBridge to approve and publish would preserve that responsibility; the exact employer/SkillBridge workflow still needs confirmation. [AI-proposed: interpretation; Missing: workflow]

## Not in this prototype

Across all three phases, focus on completing challenges, producing credible evidence and using that evidence in hiring. The following exclusions are team decisions from the constitution discussion:

- **An open marketplace:** no unrestricted company posting, hundreds of challenges, automatic team matching or personalised recommendations. Keep participation and opportunities curated.
- **Fully automated assessment:** no AI deciding certification eligibility, authorship or candidate rankings without human review. Engineer sign-off remains part of the offer.
- **A complete recruitment system:** no interview scheduling, recruiter CRM, offer management, contracts or payroll. Phase 3 stops at applications, shortlisting, interview invitations and recorded outcomes.
- **Paid client-project delivery:** no businesses commissioning production work from student teams with deposits, delivery guarantees or ongoing support. This would reopen the earlier business model.
- **A learning platform:** no courses, tutoring, prizes or elaborate gamification. Specific challenge feedback stays in scope.
- **Expansion infrastructure:** no native mobile apps, deep LinkedIn or ATS integrations, enterprise administration, subscriptions or complex billing. Simple payment and sharing mechanisms are sufficient.
- **Formal accreditation or employment guarantees:** the certificate records an assessed result. What employers actually do with it remains to be established.

**Scope rule:** a feature belongs only if it helps users complete the journey or helps measure completion, payment, credibility, repeat participation, review cost or hiring use. Everything else waits. [Team decision]

The simulated outcomes in Phase 1 do not exclude real submissions, review, payment or recruiter testing in later phases. The exclusions above apply throughout the prototype.

## Open alignment

- The [older experiment card](../evidence-log/experiment-card.md) still contains company-approval wording and an earlier phase sequence. The current team decision gives SkillBridge ownership of requirements, the rubric and certification, with engineer review. Align those artifacts separately; this draft does not change earlier test results or thresholds. [Contradictory]
- Remaining roadmap decisions: minimum page/team scope, placement of leaderboards, review-cost and consistency standards, and employer payment/return targets. Define the original ten-student cohort and the second-challenge availability reference before testing. Apply the scope rule above when selecting pages and features. [Missing]
- **Stated willingness to pay has support.** The [recorded student interview, F03](../evidence-log/validation/v2-findings-2026-10-12.md), explicitly supports conditional willingness to pay €15 after completing the work and receiving specific engineer-written feedback. [Evidence-supported] In the constitution discussion on 2026-11-11, the user clarified that students have repeatedly expressed willingness to pay for certification; counts and additional source records for that repeated feedback are not yet linked here. [Missing: expanded traceability, not absence of reported interest]
- **Purchase conversion and hiring effects remain open.** The interviews support keeping the certification offer as a working hypothesis; actual purchases and hiring effects have not been established. Phase 1 simulates payment and recruiter responses. The real student-payment test has no phase yet; the suggestion to add it to Phase 2 has not been adopted. Employer payment in Phase 3 tests a separate revenue hypothesis. [Missing]
- The team also identified MongoDB suitability as an unexplained assumption. The [proposed data-model check](tech-stack.md#data-model-validation) should precede substantial implementation; no database validation is claimed. [Missing]
