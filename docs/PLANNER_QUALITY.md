# Local planner quality scorecard

This is the review record for the local planner. The current build is suitable for a supervised walkthrough with fictional data. A production release, suitability for real school records and an overall 10/10 rating remain unproven.

## Student walkthrough review

The local planner is ready for a guided trial with fictional records. Its strongest feature is the connection between a GPA goal, course estimates and a short weekly plan. The most important unresolved risk is a student assuming a listed date guarantees an open application.

| Issue found | Change | Evidence or next check |
|---|---|---|
| Search controls pushed results below the first phone screen | Put collections in a selector, group secondary filters and show two columns on wider screens | At 390 × 900, the first opportunity moved from 1,551 to 710 CSS pixels from the page top. The first degree example moved from 1,900 to 766. |
| The sample student saw 70 of 82 programs labeled as recommendations | Show up to eight ranked matches after applying search and filters. Keep all examples in All programs. | Check whether students can explain the reasons and find a school outside the first eight. |
| A full transcript buried controls for the GPA goal | Move section links up and show editable class summaries | The sample Academics page fell from about 7,560 to 4,301 CSS pixels in height. Check editing and saving on a school device. |
| Saved totals omitted some kinds of listings | Count known dates, competition leads and catalog records together | A browser test saves all three kinds, searches each one and checks the empty state and reset. |

Measurements used headless Chromium with the fictional Jordan profile on December 29, 2026. They describe layout. The pilot below measures whether people actually find the right answer.

Before a wider release, check the closest deadlines at each provider, establish a regular review owner and schedule, and observe people completing the walkthrough without coaching. A working offline copy eventually runs out of dated listings unless the data is refreshed and the file redistributed.

## Local performance check

An offline Chromium comparison alternated ten loads of each standalone file on a 390 × 844 CSS pixel viewport. Median times in this cloud workspace are approximate. Startup includes loading the document and waiting two animation frames. Navigation measures the first opportunity article plus two frames. Search measures each of five edits per run through two frames.

| Task | Previous build | Current build |
|---|---:|---:|
| Open Today | 689 ms | 640 ms |
| Navigate to Opportunities | 117 ms | 91 ms |
| Search update | 34 ms | 36 ms |

Results varied across runs. These timings do not establish a general speed improvement. The planner now builds the 3,814-school search index on demand and skips historical matching when browsing current dates. Check on physical school devices before considering a language change.

## Engineering evidence

| Area | Evidence | Remaining gate |
|---|---|---|
| Product problem | Single profile drives grades, three paths, suggestions and a weekly plan | Observe whether students use it for a real choice and voluntarily return |
| Product vision | Two-way links connect Today, Academics, Explore, Programs, Opportunities and My plan | Students and counselors must be able to explain the plan independently |
| Working prototype | Clean locked install, local build, browser flow and full repository checks | Check physical devices, screen readers and common school browser settings |
| Differentiation | Tasks consider time, target feasibility, opportunity dates and saved choices | Compare decisions with a student’s usual workflow |
| Source trust | 143 cycle records, 302 older high school records and 206 directory pages with provider links and eligibility text, known expired dates excluded, uncertain fees separated | Reopen each live site and check the actual rules for this cycle |
| Personalization | Three fictional fixtures and paired changes to grades, cost, location, training route and available time | Review systematic errors across student situations and additional states |
| Usability | Keyboard focus, 320 and 1280 CSS pixels, one main title per view, no horizontal document overflow in tests | Measure effort and comprehension with permission |
| Retention | Monday-based scheduling with completion, replacement, dismissal, snooze and undo | Four-week voluntary return study |
| Privacy | Loopback static server, restrictive headers, no telemetry, opt-in local persistence, delete and bad-data recovery checks | Independent privacy and security review before real student use |
| Engineering | GPA engine shared with main site, validation and scheduling independent from rendering | Repeat checks after schema, dependency and source changes |

## Reproducible acceptance checks

Use [the local instructions](../planner/README.md). Recorded in the current workspace after a clean locked install.

- `npm run check` runs lint, type checking and 378 passing Vitest tests across 53 files. The planner includes 116 tests including an independent integer threshold sweep across 1,002 target and scale combinations. Those combinations cover a defined two-course example, not every school policy.
- `npm run planner:test` runs a production client in headless Chromium. Nineteen subtests cover custom profile persistence, changing a personal action, dated shortlists, personal source flags, saved counts across collections, date filters, source evidence, credit-weighted summaries, direct routes, program comparisons, competition bookmarks, static-file boundaries, 14 screens at each of two widths with axe WCAG A/AA rules, keyboard navigation, solver edits, personalization, saved costs, deadline and cost filters, returning to a saved result beyond page one, county search, college lookup, CSV import, subject credits, personal source flags, location filters, later-stage saves, local persistence, reset and corrupt data recovery. No automated violations were reported on these views. A separate offline test loads the exact portable file at a simulated loopback origin with networking disabled. The managed browser blocks direct file navigation, so double-click behavior on other machines remains untested. Inactive UI states, assistive technology, comprehension and every browser require separate review.
- `npm run beta:test` checks invitation handling, origin restrictions, feedback validation, count retention, a phone-sized browser session, report submission and sign-out across tabs. See the [hosting checklist](PRIVATE_BETA.md) for live checks that depend on a chosen host.
- `node --test prototype/math.test.mjs` passes the earlier eight math tests. The original prototype runs separately.
- `npm audit` reported no known dependency vulnerabilities for the installed lockfile. This is a point-in-time dependency check. It does not certify application security.
- The Next.js production build supports a local planner without environment settings. The separate configured build uses the CI placeholders in `.github/workflows/ci.yml`. It exercises compilation, not authentication or a real Supabase deployment.
- Visual review used the Water and Stone palette, primary teal, signal yellow, mineral surfaces, ink, muted text, accent red, strong/subtle borders and locally bundled Bricolage Grotesque and Atkinson Hyperlegible Next. Check 200% zoom, keyboard order, screen reader announcements and reduced motion again on target devices.

## Catalog checks on December 29, 2026

- The [catalog tests](../src/lib/planner/catalog.test.ts) compare the complete set of high school IDs, links, sponsor names, eligibility text and original check dates to the local source files. The 302 records have 280 distinct provider URLs. Some providers describe multiple awards on one page.
- The state and grade sweep checks 204 combinations of grades 9 through 12 in 50 states and DC. Each has state funding in the catalog. The tests check that profile matches respect listed states, weekly opportunity tasks refer to active records and the list stays at three tasks or fewer. They do not establish full eligibility.
- The 206 directories are separate from individual matches. Test the location filter with Mendocino County in CA. Search all records for High School Tech in OH with the paid filter, save it and follow it from My plan.
- Source review should start with the nine upcoming dates through January 28, 2027, across all grades and states, including the January Army ROTC round. Verify the earlier local nomination deadline for Kentucky, Michigan’s priority deadline, Oklahoma’s senior cutoff and military service obligations. The original workbook checks were blocked. These nine historical milestones are separate from the provider review below.
- To expand the catalog, add validated JSON records in `data/programs` or `data/scholarships`. Reassess grade, fee, participation cost and cycle exceptions in the catalog and matcher. For directories, update `data/award-sites`, the state imports in `src/lib/scholarships/local.ts` and county names in `planner/opportunities.tsx`. Review the expected counts in tests, docs and interface copy and rebuild the offline file.

## Additional data and review priorities

The [current cycle table](../data/discovery/README.md) has 143 records. The [18 initial reviews](../data/discovery/provider-review-2026-12-29.md) and [114 subsequent provider checks](../data/discovery/directory-review-2026-12-29.md) account for 132 records. After the [December 29 follow-up](../data/discovery/follow-up-2026-12-29.md), 113 windows were confirmed open, 14 had scheduled openings, three had verified dates without confirmation of acceptance, one had closed and one was unavailable. The other 11 are organizer invitations. The 127 current results include those invitations and the three leads requiring availability checks. The next review is due December 31. The original workbook is a separate historical catalog.

- The [college finder](../data/colleges/README.md) includes 3,814 distinct name and website pairs from a secondary distribution of 2024 IPEDS. The tests check HTTPS address format, deduplication, search and 100 exact name links to campus aid pages. The directory cannot verify degree offerings, accreditation, availability or cost.
- The 92 additional listings are for college, graduate or adult stages. Tests verify source links, dates and separation from current actions, even if all are saved. The 302 high school records stay separate. Searches for TEACH Grant should surface the exact title and show its repayment risk.
- Review the [early preparation guidance](../src/lib/planner/early.test.ts), [service and loan terms](../src/lib/planner/commitments.ts) and [scheduling tests](../src/lib/planner/scheduling.test.ts). Examples include junior testing windows, public school requirements, term-specific Kentucky deadlines and snoozing near a provider cutoff.
- CA, MN, MO, TN, VA, VT and WY lack state-tagged high school experiences in this catalog. Seven sites in the workbook's research queue still need checking. None of those leads enters the student matcher. The network blocked all nine near-term provider checks and the seven research leads.

## Further checks and human testing

- Rechecked 48,445 historical ID, state and year combinations from the 2016 and earlier Scorecard extract against the separate causaldata 0.1.4 Stata distribution. No differences in these three columns were found. This does not establish current campus identity. 2,689 directory entries have a historical federal reference.
- The [CSV tests](../src/lib/planner/scorecard.test.ts) use synthetic figures and test zero, suppressed, conflicting and ambiguous values. A live Department of Education release remains untested. The [access guide](PLANNER_DATA_ACCESS.md) documents public downloads and API requirements.
- The standalone pilot worksheet was checked with fictional aggregate counts, invalid combinations, partial follow-up, reset, narrow layouts and print formatting. The user study still needs consenting participants. It should take place before anyone relies on the prototype with real records.

## Data review before advising students

The provider review covers the dated cycle table only. Treat the 105 academic and training examples, the apprenticeship directory and the 18 competitions as discovery leads. The 18 occupational references point to BLS pages. The planner does not copy current wages or placement figures. It uses historical checks in the repository for scholarship and experience records. Never infer a fresh verification from an HTTP success.

1. Use the provider URLs in `src/lib/planner/paths.ts`, `campusPrograms.ts` and `challenges.ts` and the records loaded by `src/lib/planner/catalog.ts`. Review the official catalog, confirm the credential, site, active cycle, coursework, costs and prerequisites. Correct broken links and remove discontinued programs.
2. Review the official opportunity terms, including current cycle, application time zone, fee, grade, age on the relevant day, residency, citizenship, funding, effort and travel. If the deadline is rolling or unknown, leave it that way. Record any mismatch and keep that item out of advising until resolved.
3. Update the corresponding files in `data/programs` or `data/scholarships` only when the review is complete. Update matching rules when the source changes. Rebuild, run the tests and review the visible card, weekly action and printed plan. Retain a review log with record ID, official URL, cycle, date, reviewer role, fields confirmed, unresolved points and next review date.
4. A monthly review should prioritize the next 30 days. The local app flags dates older than 90 days and archives records after 365 days. A stale item can prompt a verification task but should never be treated as proof of eligibility.

## Pilot protocol

Start with five students, two parents and at least one counselor after obtaining appropriate permission and participant agreement. Use fictional fixtures. Do not collect names, transcripts, school IDs, family income or browsing histories. Clear each browser at the end of the session. For a longitudinal test, participants can keep a fictional plan on their own device by choice. No outreach or real-user study has been performed.

1. Ask what education decision the participant most recently struggled with. Observe how they would normally decide. Do not demonstrate the interface first.
2. Start timing at **Create my own plan**. Stop when they can identify a useful action. Count abandoned or assisted starts separately. Ask which information changed the suggestion.
3. Give them Jordan’s plan. Ask what grade would help, how to verify an opportunity, what it costs and what they should do this week. Ask them to identify uncertainty and distinguish a task date from a provider deadline.
4. Switch to Riley and Alex. Ask what changed because of the profile. Have a counselor check a positive match, a mismatch, a missing eligibility fact and a GPA calculation against independent evidence.
5. Ask for one action they would choose and one they would discard. Collect aggregate completion counts the following week. Ask about voluntary return at the end of week four without reminders during the measurement period.

| Metric | Proposed target | Record |
|---|---|---|
| Time to first useful plan | Median below 180 seconds | Seconds and assistance count |
| Onboarding completion | At least 90% | Independent finishes / starts |
| Explanation | At least 90% | Correctly described reasons / participants |
| Action clarity | At least 95% | Could state all assigned actions / participants |
| Weekly completion | At least 70% | Did one action / participants assigned work |
| Week-four retention | At least 50% | Voluntary week-four users / initial cohort |
| Counselor usefulness | Mean at least 9 out of 10 | Scores, number of raters and disputed facts |
| Source integrity | 100% | Confirmed displayed deadlines / displayed deadlines |
| Safety | Zero critical issues | Unresolved critical privacy, accessibility or calculation findings |

All participant metrics are unmeasured. Report counts alongside percentages. A five-student pilot identifies problems and cannot establish population-level retention or fairness. Any confidently wrong eligibility decision, missed deadline, data exposure or inaccessible core task warrants correction and a repeat check before expansion.
