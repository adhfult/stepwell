# Stepwell local planner

## Use the single file

Download `Stepwell.html` and open it in a modern browser that permits local HTML. It includes the app, demonstration records, artwork and fonts. On first use, choose Jordan’s fictional plan or create a blank plan. No student data is embedded in the file when you use it. Browser storage on file URLs varies and can change when you rename or move the file. Use the server below for a stable storage origin or on managed browsers that block local files.

To rebuild the portable file after installing dependencies, run `npm run planner:offline`. The output is `build/Stepwell.html`.

## Run locally

Use Node 24 and npm from the repository root.

```sh
npm ci
npm run planner
```

Open http://127.0.0.1:4174 in the same machine’s browser. Stop with Ctrl+C. The command builds the TypeScript client and starts a loopback-only static server. Rerun it after edits. No Supabase instance, login, API keys, system fonts or data imports are needed. Access to provider websites is only needed when following their links.

In the full repository, `npm run dev` and `npm run build` also embed the planner. Without Supabase credentials, public planner routes serve it automatically. With a configured backend, use `/local-planner` to open the separate browser-only plan. Restart after editing the standalone planner. The earlier browser prototype stays in `prototype/` with separate storage. Nothing imports an old student record automatically.

## Private trial and feedback

Use the [private beta guide](../docs/PRIVATE_BETA.md) to run the invite-only version with in-memory plans. In the beta, **Feedback** sends only the selected issue, page and optional public listing ID after confirmation. On a local or offline copy, **Copy summary** prepares text you can share privately. Nothing is sent. **Privacy & data** explains browser storage and lets you clear the plan. Delete exports separately.

## Personalize your profile

Open **Profile** or start a new plan. All new choices are optional. Previous plans keep their quiz answers, saves and single strength.

- Pick interests across 18 fields. **Show this interest first** lets you prioritize a field over earlier quiz answers. Deselecting the field removes that preference. The preview updates before saving.
- Choose several strengths, values and opportunity types. The wish list moves matching types up in **This cycle**. Eligibility checks still apply.
- Choose a direction after high school independently of your preferred credential. Working, creating, taking a gap year and starting a business all have suggested activities. Your own step can take a five-minute slot within the three-action weekly limit. Replacing it clears the previous step’s completion or snooze.
- Your written goal appears on **Today**. Free text stays local and does not change match scores. Keep private details out of it. Only save on a browser you trust.

## New planning tools

- **Opportunities → This cycle** and **Programs → Browse dated programs and events** surface dated leads, organizer invitations and future openings. Follow the [CSV update guide](../data/discovery/README.md). Use **Confirmed open** for recently checked provider windows. Review any fee and time zone before acting. See the December 29 provider checks for the [114 directory leads](../data/discovery/directory-review-2026-12-29.md) and [18 initial reviews](../data/discovery/provider-review-2026-12-29.md). A verified cutoff without evidence of acceptance appears under **Check availability**.
- **Best fit first** orders dated leads by profile and timing. **Profile shortlist** excludes uncertain dates and known grade or local conflicts, and requires a matching signal. **Earliest date** uses the next applicable cutoff or event. Cards show earlier deadlines and the date of the underlying evidence. Expand **Filter dates and subjects** for your state, online format, reported free entry or the next 30 days. Grade and location tags come from public descriptions. Unspecified rules and commitments still need to be checked.
- **Saved dates** support personal checks from My plan and the listing itself. Flagging a change hides the listing from active results. Use **Review flagged listings** to clear the flag. A personal check stays on your device. It never changes the public status, revives an expired date or creates a weekly action.

- **GPA & grades → Cumulative GPA calculator** opens directly at `/gpa` or `#GPA`. Use **Start with blank grades** to clear the draft. Add a prior cumulative GPA once or up to 30 separate periods, then enter only additional classes. Save to keep the results or undo before saving. Six credits at 3.00 and two at 4.00 produce 3.25. A missing weighted value uses that period’s unweighted GPA. GPA credits count attempted work. Only earned credits you enter in the summaries count toward the overall graduation goal. Subject credit requires individual course assignments.
- **Programs → All programs** shows 106 entries across the US, including 63 additional examples linked to matching school directory records. The directory establishes a school reference only. Confirm actual offerings, credential and current admissions rules. Compare up to three saved programs in **My plan**.
- **Opportunities → All records** covers 394 historical records across stages. Quick links show high school funding, internships, research or summer programs. **Competitions** contains 18 separate undated leads with organizer links and preparation ideas. They have no verified cycle, fee, eligibility or check date and stay outside the review CSV and weekly recommendation pool.
- **GPA & grades → Graduation by subject** uses credit rules you supply. Try a fictional three-credit Math requirement with a C minimum. Assign Algebra II and Statistics to see one completed credit, two projected credits and one remaining.
- **Programs → Find more colleges and campus scholarships** links to 2,689 historical federal school IDs. The optional College Scorecard institution CSV importer reads an unzipped public file on your device. It clears the figures when you leave the page.
- **Opportunities → Find internships and research** separates online, home-state, other-state and US sites with no state listed. Results include uncertain eligibility. Check travel and school rules.
- **My plan → Record a personal source check** lets you flag changed terms and remove a saved lead from current suggestions until you clear it or the source changes.
- **Source review** runs during the portable build or on demand with `npm run planner:review`. The outputs are `build/Stepwell-review.csv` for the whole catalog and `build/Stepwell-dates-review.csv` for the priority list of dated sources. Run `npm run planner:freshness` with Git and a connection to GitHub to check for changed source revisions and build `build/Stepwell-freshness.md`. Use `npm run planner:providers` to check provider links and flag later modification dates. Both network checks run separately from the student app. Availability and costs require human review. See the [fee and availability findings](../data/discovery/follow-up-2026-12-29.md).
- **Usability testing** uses the standalone [pilot worksheet](pilot.html). Its figures are session-only. Print to retain aggregate counts.

See the [data access and refresh guide](../docs/PLANNER_DATA_ACCESS.md) for evidence, limitations and examples.

## Ten-minute walkthrough

1. Choose **Explore Jordan’s sample** to open **Today**. Jordan is a fictional Illinois junior in the class of 2028 who enjoys STEM and business. Choose **Create my own plan** for a clean start or use **Profile** to load another example.
2. Under **GPA & grades**, Jordan has six completed credits and three planned credits. A 3.60 unweighted goal requires a 3.80 average. Change Chemistry from a B estimate to an A to move the forecast from 3.56 to 3.67. Try changing the school’s AP bonus and switching to weighted GPA. Save before leaving.
3. Under **Explore**, try the eight questions. The final choice adapts to the top three paths. Review the evidence, a tradeoff, course ideas and a short experiment. Skip questions freely.
4. Under **Programs**, **Top matches** shows up to eight ranked examples for your current search. Choose **All programs** to search the full list. Save two options. In **My plan**, compare your estimates after grants and scholarships using the same year and expenses. Blank means unknown. Entering an optional annual budget in **Profile** changes the fit reasons. Removing a bookmark leaves its estimate available if you save the program again. Choose **Find more colleges and campus scholarships** to search campus websites by name or domain.
5. Under **Opportunities**, expand **Eligibility, fees and sources** to check each date. Change the collection from **This cycle** to **Profile matches** for suggestions that may have unknown timing. Choose **Saved** to search your bookmarked dates, competitions and catalog records together. In the historical catalog, use **Filters and sort** for cost, pay, date and type. Switch to **All records** to inspect other states and closed cycles. Open **Find local scholarship directories** for county and campus sources. Use **After high school** to explore future funding and work experiences. Confirm every fact with the sponsor.
6. Complete, snooze, replace or dismiss a weekly action. Undo in **My plan**. Print the plan using the browser print dialog. No app feature applies, submits or contacts anyone.
7. **Profile** lets you erase the local plan or replace it with Jordan, Riley or Alex. Use one tab. Keep identifying details out of the prototype.

## Checks

```sh
npm run check
npm run planner:test
npm audit
```

The browser tests use a local Chromium binary and a temporary loopback port. Set `CHROMIUM_PATH` to the executable if it is outside `/usr/bin/chromium`. They use a fixed date for repeatable deadline and interface checks. Real use takes the local calendar date. A separate unit suite exercises cutoffs and week changes. See [the quality scorecard and pilot protocol](../docs/PLANNER_QUALITY.md).

## How to interpret a plan

- **Grades.** The [shared GPA engine](../src/lib/gpa/gpa.ts) uses credit weighting and a 4.0 scale with plus/minus grades. A+ is 4. Honors defaults to +0.5 and AP, IB and dual enrollment to +1. A failing grade gets zero bonus. For the selected scale, subtract earned points from target GPA times total credits, then divide by planned credits. The required average rounds upward to hundredths. The separate letter solution searches full-precision outcomes. Straight A means the best supported projection. GPA displays round to hundredths, so check the target message for a close call.
- **Limits.** Graduation credit progress counts D− or higher. The separate subject planner applies user-entered rules to assigned courses. It cannot decide local retake policies, exemptions or transfer equivalencies. Workload is a rough adjustable planning check against a weekly limit. Estimates use two hours per regular credit and four per advanced credit per week. Future estimates never alter the current GPA.
- **Paths.** The local quiz is a transparent exploration exercise. An interest adds 3 points and each matching answer adds 2. A matching strength and a matching value each add 1 per field. A chosen focus comes first. Catalog order breaks ties. Zero-evidence options are identified as examples. Career guidance links to BLS for pay, education and outlook. No invented salary numbers or admission odds.
- **Programs.** The sample includes undergraduate degrees, shorter training and a national apprenticeship directory. The 24 added degree examples come from the [University of Illinois undergraduate catalog](https://catalog.illinois.edu/undergraduate/). They illustrate fields and do not represent a nationwide search or open admissions. The [ranking](../src/lib/planner/paths.ts) considers related fields, route, state, modality, cost preferences, personal estimates and A/B course title matches. A related class is a clue, never a prerequisite decision. Schedules, aid, real vacancies, support services and admissions require independent confirmation. School directory links and program names are leads pending live review.
- **College finder.** The [2024 IPEDS derivative](../data/colleges/README.md) supplies 3,814 unique school name and website pairs from an offline .edu subset. Exactly 100 match scholarship pages by unique institution name. Historical states and IDs are lookup aids only. Confirm program offerings, campus location, accreditation and aid directly. This build did not check live websites.
- **Opportunities.** The [catalog](../src/lib/planner/catalog.ts) includes all 302 high school records in the repository’s program and award lists. There are 226 scholarships and grants across all states and DC, plus 38 summer programs, 27 internships and 11 research experiences. [Matching](../src/lib/planner/matches.ts) considers listed location, cohort, grade, age range, interests, cost, academic information and schedule. State tags are conservative. A student able to travel should also try **All records**. General college funding appears under **Future options** before grade 12 where no earlier rule is known. Read the eligibility text for early steps, citizenship, income, transportation, school nomination and exact age requirements.
- **Cost.** The paid filter includes stipends. A separate filter shows 38 experiences describing free participation or covered tuition. Three of those also pay. Check travel, housing and supplies. Application fees use explicit evidence or the private scholarship list’s fee exclusion policy. The 284 listings with unknown application fees stay out of the no-fee filter.
- **After high school.** The 92 additional source records cover 57 funding options and 35 experiences. Filter them by college, graduate or adult stage and save a reference to My plan. They cannot trigger high school tasks. The search prioritizes exact titles when sorted by best fit. A FAFSA flag means the record calls for aid paperwork. A missing flag leaves requirements open. Read each sponsor’s rules for work requirements and conditions that can turn a grant into a loan.
- **Timing.** The historical catalog has check dates from September 28 to October 6, 2026. No live refresh occurs. The app distinguishes priority, final and multiple-round dates where available. Typical dates are never rolled forward as confirmed. Records over 90 days old carry warnings and those over 365 days old disappear from active planning. Use **All records** to inspect the archive. Check the exact time and time zone on the provider’s site.
- **Directories.** 103 college and 103 foundation pages cover CA, FL, NY, PA and TX. Choosing a county narrows results to local and statewide foundations. This filter is temporary. Directories do not count toward the 302 opportunities or generate tasks.
- **Weekly actions.** The [scheduler](../src/lib/planner/week.ts) weighs academic needs, deadlines, source age, constraints and saved options. It takes at most one task per area, three total, within the time budget. A Monday starts a new week. Planning days are suggestions that adapt to remaining days. Finishing a task generally suppresses it for 28 days. Snoozing raises priority next week. A task with a provider date before next Monday cannot be snoozed past that date. A planned day and a recorded provider date appear separately. Replacement lasts this week and dismissal lasts until undone. The list can shrink when no replacement fits. Activity stores the latest decision per task, capped at 500. Changing inputs can retire tasks.
- **Privacy.** School policies and personal source checks are saved with the plan. A tab session is the default. Remembering a plan opts into unencrypted local storage on this browser origin. Session restore and shared devices can expose data. Close other tabs first, clear the plan and remove exported copies separately. Printouts and external destinations are outside the planner.
