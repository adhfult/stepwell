# Stepwell data access and refresh guide

Reviewed December 29, 2026. The local planner works offline. The initial network checks to College Scorecard, NCES, CareerOneStop, USAJOBS, Berkeley Lab and Fermilab received HTTP 403 from the environment proxy. That response says nothing about the providers’ availability to the public. No student information, credentials or source updates were sent. No site was added to the repository’s scraping allowlist.

## 1. Verify deadlines and keep a review history

Run `npm run planner:review` in the source bundle. It regenerates `build/Stepwell-review.csv` from the same local catalog and date rules as the planner. The portable build also runs it. Use `npm run planner:review -- 2026-12-29` for a repeatable snapshot. It reads no student plans. The 743 rows cover the existing 600 records and sources plus 143 separate cycle review rows. Follow the [cycle update guide](../data/discovery/README.md) for date handling and source links. The report includes the Oklahoma senior deadline and Kentucky home-school term so reviewers can see conditional dates. Other applicants may have different deadlines.

The same command creates `build/Stepwell-dates-review.csv` for the current cycle. Rows link to both the application site and the evidence. **Check now** covers missing or expired evidence, upcoming badge changes that are due, newly opened windows and unconfirmed dates within 14 days. The [first 18 reviews](../data/discovery/provider-review-2026-12-29.md) and [114 additional checks](../data/discovery/directory-review-2026-12-29.md) used official provider pages on December 29. The updated report shows zero immediate checks, 135 within two weeks, seven to monitor and one ended. Start with Seed Scholars on December 31. The batch of open windows checked December 29 loses its confirmation badge on January 6 or earlier on a final cutoff day. Review each provider before restoring it. **Within two weeks** covers other approaching review dates. The queue distinguishes opening, earlier cutoff, aid cutoff, main cutoff and event start. The next listed cutoff or event drives the 14-day reminder. The queue reads local records only. Keep the original review dates until a human checks each provider.

For the older catalog, review **Within 30 days** first, followed by passed deadlines, typical timing and older sources. At the December 29 baseline there are nine original high school milestones through January 28. Confirm the actual cycle, date, time zone, earlier school deadlines, eligibility, fee, effort and payment or service obligations. A working link alone cannot confirm these details. Record the review in the workbook’s **Review log**. Keep a separate copy of that workbook before replacing a build.

For validated corrections, edit the corresponding source JSON under `data/programs`, `data/scholarships` or `data/award-sites`. Change the historical check date only after a real review. Recheck conditional rules in `catalog.ts`, `commitments.ts` and `matches.ts`. Update test cases, then run `npm test` and `npm run planner:test`. The original repository has a separate monthly check under `.github/workflows/scholarship-recheck.yml`. The local planner runs no background job. Use `npm run planner:freshness` to compare the five GitHub sources on demand. Run `npm run planner:providers` for a read-only check of provider links and modification headers. The daily workflow checks a rotating batch, covering the list each week. See the [evidence review instructions](../data/discovery/README.md#keep-evidence-current).

Students can use **My plan → Record a personal source check**. A reported discrepancy removes the item from active suggestions and actions. A same-details note suppresses redundant verification for 30 days, except during the last seven days. The source date and eligibility remain independent. The note is tied to the stored version and milestone. A later round or newer record prompts a fresh review.

## 2. Compare tuition, aid and graduation outcomes

- Under **Programs → Find more colleges and campus scholarships**, select a state and search by name. The NCES links use historical federal identifiers. Check campus identity before relying on the profile. The [index provenance](../data/colleges/README.md) explains coverage.
- Open the [Department of Education’s College Scorecard data page](https://collegescorecard.ed.gov/data/). Download the institution-level data and unzip it. In **College finder → Import tuition, aid and completion data**, select the institution CSV, usually named `Most-Recent-Cohorts-Institution.csv`. No API key is needed for local files.
- Matches require unique UNITID, institution name and state agreement. Input stays on this screen. A navigation, reload or explicit clear discards it. The source package and HTML contain no imported financial figures. Use only public institutional files, up to 500 MB. The import was exercised with generated test rows, including quoted text spanning chunks. Current federal release compatibility awaits a real file.
- Compare listed in-state and out-of-state tuition and fees (TUITIONFEE_IN and TUITIONFEE_OUT), average net price (NPT4_PUB or NPT4_PRIV), Pell recipient share (PCTPELL) and completion at 150% of normal time for first-time, full-time students (C150_4 or C150_L4). Reporting years and student populations differ. Check the release’s dictionary. Missing, suppressed and invalid values stay unavailable. Never subtract aid again from a net price. Use each school’s calculator for a personal estimate.
- A separate server-side [Scorecard API](https://collegescorecard.ed.gov/data/api/) adapter in the full repository uses an api.data.gov key. It is outside the offline planner. Keep all credentials out of the student-facing bundle.

## 3. Locate work and research opportunities

Use **Opportunities → Find internships and research**. Location groups remove passed cutoffs and archives. Confirm city, age, prior coursework, commute and housing. A site without state tags can still require travel. The seven leads in the workbook’s **Research queue** need official confirmation before inclusion.

| Source | What it can supply | Access |
|---|---|---|
| [CareerOneStop](https://www.careeronestop.org/LocalHelp/EmploymentAndTraining/find-youth-programs.aspx) | Local youth employment providers | Public search. The repository’s API import requires a user ID and token. It does not provide a scholarship feed. |
| [USAJOBS](https://www.usajobs.gov/) | Federal internships and student hiring | Public search. The repository’s search API adapter requires a key and the registered email. Check each job’s high school eligibility. |
| [NCES IPEDS](https://nces.ed.gov/ipeds/datacenter/DataFiles.aspx) | Institution directory, tuition, financial aid and graduation surveys | Public annual data files. Match UNITIDs and survey years before combining. |
| [Federal Student Aid](https://studentaid.gov/understand-aid/types/grants) | Federal grant rules and next steps | Official pages require human review. |
| [College Scorecard](https://collegescorecard.ed.gov/data/) | Institution and field-of-study releases | The local importer uses only institution CSVs. |

## 4. Plan courses against a school policy

Use **GPA & grades → Graduation by subject**. Enter the public handbook or policy name, subject, required credits and minimum passing grade. Assign each class once. Verify repeated courses, transfer credits, course substitutions and the graduation year’s rules with the school. Unknown requirements remain open. A projected deficit can prompt one academic action within the weekly limit. The tool cannot certify graduation eligibility.

## 5. Test with people

Open [the offline facilitator worksheet](../planner/pilot.html). Follow the [pilot protocol](PLANNER_QUALITY.md) using fictional records and appropriate permission. Enter aggregate counts, print before leaving, and avoid participant names or real grades. The worksheet has no persistence. Check whether students can tell a planning day from a sponsor deadline and a recorded cost from a personal estimate. All pilot outcomes remain unmeasured.
