# User feedback: prototype testing rounds

Rule from the course guide: two prototype-testing rounds, one with at least three real people. Classmates count as target users only if they match the profile (2nd–4th year tech students seeking a first internship); otherwise they are pilot users. Synthetic personas are rehearsal only and validate nothing.

Thresholds come from [roadmap.md](../specs/roadmap.md) Phase 1 validation, set before testing:
- **V2 completion:** ≥ 4 of 5 target students complete the flow without facilitator help or blocking errors, and can explain that payment cannot buy a pass.
- **V3 certify demand:** ≥ 30% of students with an approved pass, and at least 2 students, click "Certify for €15".

## Round 1 (2026-11-30)

| Field | Record |
|---|---|
| Date | 2026-11-30, evening. Thresholds written down and frozen at 19:45, before the first session |
| Facilitator | Andrea Ravano, also acting as the reviewer on his own laptop |
| Build | Live build at https://skillbridge-jade-rho.vercel.app. Sessions ran after 19:45 and before 21:13. The live build updated twice in that window (`67ebe4d`, then `af87a53` from 19:54, then `cb52405` from 20:37); which commit each session ran on was not recorded. Those updates changed grading-prompt marker escaping, the upload attempt check and the live-session editor, not the sign-up, upload, result, review or certify screens tested |
| Participants | n = 5, coded T1–T5 (no real names in the repo). All computer-science students at Politecnico di Milano, Italian, applying mainly to Italian/EU roles. Four had paid for a credential before; two had job-hunted, one had finished an internship |
| Fit | **Target-adjacent pilot users**, not a clean target sample: right discipline, but not IE students, all from one university and country, years not recorded except T5 (3rd year), and all friends of the facilitator |
| Task | Sign up → upload a provided example solution (`examples/<challenge>/strong`) → read the AI result → wait for review → certify decision. The facilitator approved each pass. T2 was also asked to open a live session |
| Method | Facilitator silent unless the tester was stuck; time and blockers noted; three questions afterwards |
| Briefing | Testers were told upfront: challenges are examples written by the team, not by companies; the €15 payment is a fake door and nobody is charged; grading accuracy cannot be claimed yet |
| Data | Made-up names and emails (`test…@example.com`); no personal data stored |

### Observations

| Tester | Profile | Time | Help needed | Certify? | Main issue | Quote |
|---|---|---|---|---|---|---|
| T1 | Has job-hunted, paid for Coursera/AWS credentials | ~8 min | No | Certify | None | "I paid €40 for a Coursera thing nobody ever asked about, €15 is nothing." |
| T2 | Has job-hunted, paid for credentials; privacy-conscious | ~12 min | No (upload flow) | No thanks | In a live session, the browser camera prompt appeared before SkillBridge explained it. Clicked Block and closed the tab | "Checked, not recorded? It didn't tell me that until after it asked." |
| T3 | Finished an internship, paid for credentials | ~9 min | No | Certify (counted as a courtesy click) | Contradicted the click in the debrief | "At my internship nobody even opened the certificates section of my CV." |
| T4 | Not yet job-hunted, paid for credentials | ~10 min | No | Certify | Paused at the empty accuracy section on "How it works" | "If it actually had a company's name on it, I'd pay double." |
| T5 | 3rd year, aiming for big tech, never paid for a credential | ~13 min | **Yes**: on "Pending review" asked "wait, did it fail?" | No thanks | Didn't understand that "Pending review" follows an AI pass | "Google and Meta send their own online assessment. They'd never look at this." |

**Follow-up questions**
- *Who would you show it to?* T1, T4: LinkedIn. T3: "a startup that doesn't have its own test". T2, T5: nobody.
- *Why click or not?* Cheap and painless, versus no recruiter recognition, privacy concerns and the code not being their own.
- *What would make recruiters take it seriously?* Real company challenges (4 of 5), published grader accuracy, and who the reviewer is.

### Result vs threshold

- **V2 completion: 4 of 5 = 80%. Meets the bar, exactly on it.** T5 needed help at "Pending review". Not tested: the second half of V2 (can explain that payment cannot buy a pass). Nobody was asked, so V2 is only partly met.
- **V3 certify demand: 3 of 5 = 60% (≥ 2 people). Meets the bar on paper, weak evidence.** Nobody could be charged and everyone knew it; T3 called his click a courtesy (without it, 2 of 5 = 40%); testers uploaded code they did not write; all were the facilitator's friends.

### What we learned

1. **Willingness to pay looks plausible; employer value does not.** Four of five had already paid for credentials and found €15 small. The two with the most recruiter exposure or the highest targets (T3, T5) doubt that employers look at certificates.
2. **Big-tech applicants may be the wrong segment.** They expect each company's own online assessment. Students applying to startups and mid-size firms without their own test look like a better fit, which matches the target in [opportunity.md](opportunity.md).
3. **Recruiter trust needs a named source.** Real company challenges and a credible, named reviewer came up repeatedly.
4. **Localisation.** Four of six challenges are country-neutral. The DNI/NIE challenge is Spain-specific and checkout totals likely assume Spanish VAT; for Italian students, codice fiscale or partita IVA would be the equivalent.
5. **Sample limit.** Politecnico di Milano already carries weight with Italian recruiters, which may explain part of the lukewarm certify response. Students from less-known universities may need SkillBridge more.

### Changes identified (issue → planned change)

These come straight from round 1. **They are not in the `final` build.** We chose not to change the app on the hand-in night, so they are the first next step.

| Issue | Evidence | Planned change |
|---|---|---|
| "Pending review" read as a fail | T5 asked "wait, did it fail?" and needed help | A 3-step tracker on the result page (AI graded → human review → approved) and "You passed the AI check. A reviewer is confirming it." |
| The camera was refused because the browser asked before we explained | T2 clicked Block and left the session. The explanation exists, but as line 2 of a list above the camera check | A short camera screen before the browser prompt: "checked, never recorded", what happens if it turns off, and an upload alternative |
| Recruiter trust depends on who stands behind the certificate | 4 of 5 asked for real company challenges; reviewer identity came up | Name the reviewer and their background on the certificate; get one real company challenge (already the next test in [opportunity.md](opportunity.md)) |
| Spain-specific challenges | DNI/NIE and checkout totals assume Spain | Label the country on each challenge; add country-neutral or local variants |

## Round 2 (retest)

**Status: not yet run.** Planned once the first two changes above are live:
- T5 on a different challenge, and one new tester: pass if both understand "Pending review" without asking.
- T2 on the camera screen: does he allow the camera, and is his question "can I say no and still do it?" answered on screen?
- At least two non-Italian IE students, so the group matches the target user.
- Do not mention the fake door until after the certify decision, so V3 is a cleaner signal.
- Ask every tester whether payment can buy a pass, to cover the second half of V2.

## Earlier evidence (not prototype tests)

Interviews, the survey (n = 17), the pilot (n = 11), the recruiter CV comparison and the 11 Nov social-competition feedback tested the problem and the claims, not this build. See [validation/](validation/) and [claims-changed.md](validation/claims-changed.md).
