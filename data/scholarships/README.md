# Official scholarship list

One file per state (`<code>.json`) plus `federal.json` and `private.json`
(private national programs, ids `pv-...`), in the format in
`docs/specs/scholarships.md` ("Listing format"). Loaded by the
`official_list` import (`src/jobs/sources/official-list.ts`), which rejects
anything off-format.

## Application fees • January 2, 2027

The [fee evidence file](reviews/fees.json) covers all 283 awards in this review. Each ID links to up to three official sources. The fee review date is separate from the general listing check. This review does not refresh deadlines, eligibility, or open status.

| Outcome | Awards | Interpretation |
|---|---:|---|
| Confirmed | 86 | No separate charge for applying for the scholarship. Includes 79 state, 4 federal and 3 private awards. |
| Undisclosed | 197 | The reviewed sources did not establish a fee for all relevant applicants or campuses. |
| Unavailable | 0 | Reserved for awards where no usable program guidance could be accessed. |

No positive application fee was confirmed. All 197 unresolved fees remain null and are excluded from the no-fee filter. Fees for tests, college admission, transcript orders, tuition, housing and participation are outside this field.

The second pass covered all 211 previously unresolved awards, starting with the 16 where access was limited. Each received at least one new official reference. All 16 now have usable guidance, although individual landing pages may still block access. [Bismarck State College](https://bismarckstate.edu/admissions/payingforcollege/applyingforaid/TypesofAid/Grants/NDStateStudentIncentiveGrant/) identifies FAFSA as the North Dakota State Grant application. The other 15 remain unknown. For example, the [Air Force ROTC applicant guide](https://www.afrotc.com/wp-content/uploads/2026/06/AY27-28_HSSP-Applicant-Guide-s-.pdf) describes tuition coverage without specifying a filing fee.

The other 13 new zeroes cover the Alabama Student Assistance Program, Indiana Workforce Ready Grant, Louisiana GO Grant, MASSGrant Plus, MassEducate, New Jersey Governor’s Urban Scholarship, three New York awards (TAP, Part-Time TAP and Scholarships for Academic Excellence) and four Texas awards (TEXAS Grant, TEOG, Tuition Equalization Grant and Texas First). [CUNY confirms FAFSA and TAP are free](https://www.cuny.edu/financial-aid/applying-for-financial-aid/) and [Texas confirms TASFA is free](https://www.highered.texas.gov/students-families/tasfa/). Awards requiring other applications still need separate evidence.

A zero needs a sponsor statement, a binding rule, automatic award consideration without another application, or explicit instructions establishing a complete free application route. For example, [USA.gov confirms FAFSA is free](https://www.usa.gov/fafsa) and [federal rules](https://www.ecfr.gov/current/title-34/subtitle-B/chapter-VI/part-668/subpart-B/section-668.14) prohibit participating schools from charging to process Title IV eligibility forms. A FAFSA requirement alone is insufficient. For extra forms and campus-specific procedures, keep the fee unknown unless the evidence covers them.

When rechecking, update the award's `application_fee_cents` and its review together. Each review records `checked_on`, `status`, `cents`, an HTTPS `source`, optional `extra` and `additional` links and a brief `note`. The review amount records exactly what the evidence supported. The UI treats disagreement between the review and a database import as unknown. Keep `checked_at` unchanged unless the whole listing was reviewed. Run `npm run check` to validate the catalog against the evidence and `npm run planner:test` for the browser filter.

## Rules for adding or re-checking entries
- Record `application_fee_cents` as whole US cents verified with the sponsor. Use `0` only when the sponsor confirms no application fee. Use `null` or omit the field when unknown. An award amount, covered tuition or private listing ID cannot establish a zero fee. Keep the private list exclusion rules below.
- Official government pages only (state agencies, public university
  systems they point to). `private.json`: the sponsor's own program page; no
  loans, fees, lottery-style giveaways, lead-generation sites, or programs
  only for one employer's or group's members. Unknown facts are `null`, never guessed; every
  fact should be on the linked page or a page it links to.
- 2 to 6 programs a state: the main ones a student can apply to.
- Leave out loans, conditional or forgivable loans (repaid if you don't
  finish, teach, or stay in the state), work-study, tax credits, 529 plans,
  employee-only or Guard-only programs, programs "under review" or closed
  to new students, and single-event programs.
- Deadlines: `date` only when the page prints a specific date that hasn't
  passed; a date the page says repeats each year is `usually` with MM-DD;
  otherwise `rolling` or `unknown`.
- `min_gpa` only for a hard rule. When a test score or class rank can
  replace the GPA, write it in `rules.other` instead.
- Lengths: `rules.other` at most 420 characters, `description` at most 500,
  `award.text` at most 120. No em or en dashes.
- `checked_at` is the day you checked the page.

## How to re-check
Every entry older than 12 months shows "Check the official page for this
year's details" instead of its deadline. On the 1st of each month the
"Scholarship re-check" workflow fails, and GitHub emails the owner, when
anything is due: checked more than 11 months ago, or a dated deadline that
has passed (it usually comes back next year).

1. `npm run scholarships:due` lists what's due, by state.
2. Re-read each official page, update the facts and `checked_at` by the
   rules above. Remove a program that ended; update `url` if the page moved.
3. `npm run import -- official_list --dry-run` validates the files, then
   `npm run import -- official_list` loads them.
4. Commit. The next monthly run passes once nothing is due.
