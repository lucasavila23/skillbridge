# User feedback: prototype testing rounds

Rule from the course guide: two prototype-testing rounds, one with at least three real people. Classmates count as target users only if they match the profile (2nd–4th year tech students seeking a first internship); otherwise they are pilot users. Synthetic personas are rehearsal only and validate nothing.

Thresholds come from [roadmap.md](../specs/roadmap.md) Phase 1 validation, set before testing:
- **V2 completion:** ≥ 4 of 5 target students complete the flow without facilitator help or blocking errors, and can explain that payment cannot buy a pass.
- **V3 certify demand:** ≥ 30% of students with an approved pass, and at least 2 students, click "Certify for €15".

## Round 1

**Status: not yet run on the deployed build.** [Missing]

| Field | Record |
|---|---|
| Date | |
| Build | commit shown in the site footer / `/api/health` |
| Participants | n = , screening (year, degree, looking for internship?), target or pilot user |
| Task | Sign up → open a challenge → live session → submit → read result |
| Method | Think-aloud, facilitator silent unless blocked; note time and blockers |
| Threshold | V2 above |
| Observations | |
| Result vs threshold | |
| What we changed | issue → spec change → commit → retest |
| Limitations | |

## Round 2 (retest)

**Status: not yet run.** Same table as round 1, after the top round-1 problems are fixed. Add 1–2 recruiters opening a certificate link (credibility question from the [recruiter comparison](validation/recruiter-comparison-findings-2026-10-26.md)).

## Earlier evidence (not prototype tests)

Interviews, the survey (n = 17), the pilot (n = 11), the recruiter CV comparison and the 11 Nov social-competition feedback tested the problem and the claims, not this build. See [validation/](validation/) and [claims-changed.md](validation/claims-changed.md).
