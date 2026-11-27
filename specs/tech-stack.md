# Tech stack

Version 0.4, 2026-11-11. Status: preliminary, to be revisited

Choices below come from the team's constitution discussion. Proposals and unresolved setup details remain separate from confirmed decisions.

| Layer | Choice | Why | Status |
|---|---|---|---|
| User interface | Next.js, TypeScript and Tailwind proposed | The team is familiar with these tools; the interface needs challenge details, participation and result views. | AI-proposed: confirm this exact combination. |
| Data storage | MongoDB, hosted together in MongoDB Atlas; provisional fit | The team chose MongoDB and a shared hosted database to simplify local setup. The suitability of connected records, queries and updates has not been demonstrated. | Team decision: selected tool; Missing: data-model validation. |
| Server processing | Node.js with TypeScript; server framework TBD | The team wants one language across frontend and backend, shared types and fewer development errors. | Team decision; TypeScript does not replace validation of incoming data. |
| Challenge/job content | Curated opportunities; manual entry or clearly labelled mock data | The team wants to demonstrate the mission with a small set of challenges; unrestricted posting and personalised recommendations are excluded. | Team decision: real source and update process TBD. |
| Application runtime | Local development for everyone, then Vercel for shared testing | Establish a working local setup before sharing a hosted application. | Team decision: deployment plan and eligibility pending. |

## Environment and run rules

- Local application processes connect to the shared hosted development database. [Team decision]
- Every teammate has repository access and a coding agent that can read the project's Markdown, confirmed by the user. [Team decision: readiness reported, not independently tested on each machine]
- Node version, package manager and start command: TBD. One pinned runtime, a shared dependency manifest/lockfile and one documented start command are proposed for reproducibility. [AI-proposed]
- Keep database credentials server-side and outside Git; use separate teammate access and protect shared data from destructive test resets. Exact setup TBD. [AI-proposed]

## Tools and accounts

- **MongoDB Atlas — owner: project owner (the user).** Free tier proposed: 0.5 GB storage and 500 connections under the [documented limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/), checked 2026-11-11. Account creation and teammate access remain unconfirmed. Local MongoDB is a proposed free fallback, not an agreed setup. [Team decision: owner; AI-proposed: tier/fallback; Missing: access]
- **Vercel — owner: project owner (the user).** Plan and quotas TBD. [Hobby](https://vercel.com/docs/plans/hobby) restricts use to personal, non-commercial projects; [private-repository collaboration](https://vercel.com/docs/deployments/troubleshoot-project-collaboration) has additional restrictions. Check fit before deployment; continuing local testing is the proposed fallback. [Team decision: owner; Missing: plan fit; AI-proposed: fallback]
- **GitHub/coding agents:** existing team access confirmed; no additional service selected. Atlas credentials and any deployment tokens must be configured when accounts are prepared; no secrets belong in these files. [Team decision: access; Missing: configuration]

## Data-model validation

The team identified MongoDB suitability as an unexplained assumption. A small data-model exercise should show how students, teams, contributions, assessments and certificates relate, are queried and remain consistent when updated. Include retrieving each team member's verified contribution and certificate before substantial implementation. [Team decision: proposed check, not yet performed]

Owner: team; exercise lead and acceptance criteria TBD. This check could support or challenge the existing database choice. [Missing]

## Dependencies

- Dependency manifest, lockfile and package manager: TBD. A single `package.json` plus matching lockfile is proposed for the TypeScript application. [AI-proposed]
- Confirm packages, versions and licences when the feature specification establishes their purpose. Authentication, assessment implementation and ranking rules are still open; no additional service is selected here. [Missing]

## Blockers

- Shared database availability, credentials and teammate permissions remain unconfirmed — owner: project owner. [Missing]
- Vercel plan eligibility, limits and account setup remain unconfirmed — owner: project owner; needed before hosted testing. [Missing]
- Exact UI combination, repeatable local setup and MongoDB data-model suitability remain unconfirmed — owner: team, with setup/model leads TBD. [Missing]
- No repository-access or Markdown-reading blocker was reported. [Team decision: readiness confirmation]

## AI Fit Decision

Boundary decided: exclude AI deciding certification eligibility, authorship or candidate rankings without human review. Engineer sign-off remains part of the offer because the prototype must produce credible assessed evidence. [Team decision: [prototype exclusions](roadmap.md#not-in-this-prototype)]

Whether AI assists that work, and its implementation, remain TBD for the later AI Fit session. Earlier [experiment material](../evidence-log/experiment-card.md) proposes AI-assisted assessment; this boundary does not select an AI provider or validate automated judgment. [Missing: assistance decision]

## Architecture Decision Record log

No entries yet. Entries start with the feature specification: date, decision, why, rejected alternative, revisit if.

## Constitution checkpoint

- Superseded: company ownership of challenge requirements/certification; the team chose SkillBridge ownership in the [mission](mission.md). No technical option has been explicitly rejected.
- Rationale to confirm: familiarity and flexible records support the MongoDB choice; complex relationships, search and feeds still require deliberate schema/query design. [AI-proposed]
- Team self-review identified unmeasured purchase conversion/hiring effects, unscoped leaderboards and unproven database suitability. Stated willingness to pay has interview support; that distinction remains explicit in the mission and roadmap.
- Pending: proposals and blockers above, remaining roadmap decisions and final team review. Account ownership does not confirm account setup.
