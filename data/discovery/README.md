# Current applications and events

Open **Opportunities → This cycle**. **Organizer signups** shows cases where a provider publishes signup instructions. **Confirmed open** requires a recent direct review of a provider's application status and deadline. Check seats, time zones, membership, fees and local restrictions before making commitments.

## Update the spreadsheet

1. Edit `data/discovery/cycles.csv` as UTF-8 CSV. Keep dates as text in YYYY-MM-DD format. Preserve the header and lowercase, hyphenated IDs. Add a new row for a new listing or a new cycle. Retain the old row so bookmarks still work. Correct an existing cycle under its existing ID.
2. Record the official HTTPS URL, location, eligibility, subject, fee and participation cost separately. Use `Unverified` for unknown fees. Set `source` to `provider` for direct evidence. For that evidence, set both `sourceDate` and `checked` to the day you inspected it. Record an opening day if published. A dated event can have a blank application deadline. Never substitute the event day for the application cutoff.
3. Set `status` to `Reported` when availability is unclear, `Signup advertised` for an organizer invitation without confirmed application status, `Confirmed open` only when the provider is accepting applications with a dated cutoff, or `Closed` for early closure, cancellation or exhausted capacity. Confirmed status expires after seven days. An advertised signup falls back to a reminder to check after 30 days from the organizer evidence, even if the same source was reread more recently. Listings leave the current view once the deadline passes, on the first day of an event with no cutoff, after 90 days without review, or once the underlying reference is over 120 days old. Time zones and intraday cutoffs require a human check. Reported future openings stay in **Opening later** until the listed date.
4. Run `npm test`, then `npm run planner:offline`. Review the **Cycle review** rows in `build/Stepwell-review.csv`. Open the rebuilt HTML or restart `npm run planner`. Rebuild and replace copies after changes. Existing copies use the local calendar to expire records, but cannot fetch edits. There is no background crawler or automatic publication.

A report is a research lead. Reporting a future deadline alone does not establish that an application has opened. Best fit first ranks these dates using the local profile. Profile shortlist removes known grade and local conflicts. Earliest date lets the student compare timing across regions. The weekly scheduler excludes the entire dated table pending verification. The 82 training examples and 18 competition references remain separate comparison resources. They can refer to the same organizers. Never sum them to count open applications.

## Match information

The last four columns are optional. Leave a cell empty for unknown information. A blank never proves eligibility.

- `grades` lists current US high school grades separated by spaces, such as `10 11`. Rising grades for the next school year are expressed as current grades where clear. Check other qualifications in the source.
- `states` lists two-letter state codes separated by spaces, including DC. These can identify a campus, competition location or relevant service area.
- `localOnly` can be `yes` only with a state list and a specific local condition. A program venue alone never rules out other students. County, school, commuting, age, membership and residency rules still require review.
- `format` can be `online`, `hybrid` or `in-person`. A scholarship application submitted online says nothing about remote study, so those cells stay empty.

The new 33 directory entries use the same November 21 directory snapshot as the original `cs` listings. These entries were selected for a 2027 cycle and the directory’s own review flag. Eight are tagged Skilled trades. For entry fees the label “Directory lists free entry” means the source describes the opportunity as free. Confirm fees separately from travel, equipment, tuition or other costs. Individual funding amounts are directory reports.

## Source record for December 29, 2026

The file contains 143 dated listings. Organizer sources cover 10 separately scheduled workshops for one initiative and one school competition. The other 132 are directory reports. Two reported openings are in January. The site shows 141 current dates on December 29 before personal flags, including 70 programs, workshops, research opportunities and internships. None has a confirmed open application. Direct application endpoints could not be checked from this environment. No capacity or active submission form was verified. Older federal completion records were excluded.

We reviewed public source files and retained factual listing details and links, with independently written eligibility prompts. Each row links to an organizer or application provider. The app also links to the specific source snapshots below. For directory evidence, `checked` means the day the directory was reviewed and `sourceDate` refers to the underlying reference. Combined source codes identify additional evidence for the date or application window.

- `tiger` uses [the organizer’s registration page source](https://github.com/tigerhacks-gcds/tigerhacks-web/blob/fd5e484ad12efc809821e3644d44c5a17198c2f9/register/index.html) and [home page](https://github.com/tigerhacks-gcds/tigerhacks-web/blob/fd5e484ad12efc809821e3644d44c5a17198c2f9/index.html). Both give January 23, 2027 for a competition branded TigerHacks 2026. Confirm the date and team capacity at the live site.
- `cocoa` uses [Hack Club’s signup guidance and age range](https://github.com/hackclub/cocoa/blob/70a2031dc36ee566f80af4e2b3e664ffd8cbe4af/src/pages/index.astro), the [signup link](https://github.com/hackclub/cocoa/blob/70a2031dc36ee566f80af4e2b3e664ffd8cbe4af/src/lib/site.ts) and individual city pages at the same revision. Only US pages with a named venue and a dated event were included. Confirm final locations and capacity.
- `cs` uses the [Girls in CS directory](https://github.com/anudabke/girls-in-cs-website/blob/efa267df31092538c39c797e2c37be841e32d940/docs/assets/data/opportunities.json), with the directory's own November 21 check date.
- `ny` uses the [NYC student opportunities list](https://github.com/sebastian-orozco/nyc-student-opportunities/blob/f77316fcbaefd0f8a3d0ad61d66ee95888573fa0/README.md), December 6 repository snapshot. It covers local and national listings.
- `research` uses a [November 10 research directory](https://github.com/1998x-stack/High-School-Research-Programs/blob/731220cfd912e07c135c5b68adf6622c33d65685/data/global-2026-2027.json). We excluded unclear cycles, dates that had already passed, and conflicting deadlines such as Yale Young Global Scholars.
