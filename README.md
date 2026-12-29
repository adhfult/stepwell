# stepwell

Helps students connect careers to programs and colleges using official U.S. data.
A free web app: interests, careers, programs, colleges, scholarships and a saved
plan, with no ads and no selling of student data. Built with Next.js, Supabase and
TypeScript.

## Private beta

The [beta guide](docs/PRIVATE_BETA.md) covers local testing, hosting choices, invite codes, feedback review and deletion. Use Node 24 and run `npm run beta:test` after installation with Chromium available. The beta uses a separate server, keeps plans in memory and accepts fixed-choice reports. Use fictional data for the trial. Hosting is a separate deployment step.

## Local student planner

Run `npm ci` and `npm run planner` with Node 24 to try the standalone MVP on port 4174. Open `/gpa` for the cumulative calculator and target-grade solver. Compare 106 program examples, explore 18 competition leads and plan up to three weekly actions. Browse 302 historical high school opportunities, 92 later-stage references, 206 scholarship directories and 3,814 college listings. Verify dates and eligibility at each provider. No account or Supabase configuration is needed for this local version.

Open **Profile** to combine interests across 18 fields, choose a focus, add strengths and values, and preview your paths. A goal in your own words appears on Today. You can add your own first step or explore a suggestion for your plans after high school.

Use **Opportunities → This cycle** to compare current leads by profile fit or date. **Confirmed open** filters for recently verified provider windows. The December 29 reviews cover [114 directory leads](data/discovery/directory-review-2026-12-29.md) and [18 earlier checks](data/discovery/provider-review-2026-12-29.md). Availability changes with the local calendar. Use `npm run planner:review` for the offline provider review queue. Run `npm run planner:freshness` to compare the five saved source revisions with GitHub and generate a linked report. Run `npm run planner:providers` to check provider links and modification dates. GitHub Actions checks a rotating batch daily. See the [availability and fee review](data/discovery/follow-up-2026-12-29.md) and [how to maintain the current catalog](data/discovery/README.md).

See the [walkthrough and limits](planner/README.md) and [quality scorecard](docs/PLANNER_QUALITY.md). The [data access guide](docs/PLANNER_DATA_ACCESS.md) covers federal school profiles, local cost imports, source checks, school credit rules and pilot testing.

## Run the Next.js site

Without Supabase settings, `npm run dev` serves the browser-only planner on its public routes, including `/gpa`, `/programs` and `/opportunities`. The planner also works at `/local-planner` with a configured backend. Browser plans are separate from account data. Restart after editing planner code. For the original database-backed experience, set up Supabase first.

```bash
cp .env.example .env.local   # then fill in your Supabase URL and key
npm install
npm run dev                   # http://localhost:3000
```

## Check it
```bash
npm run check                 # lint + typecheck + tests
```

## Where things are
- `docs/PRODUCT.md`: what this is, who it's for, what it isn't
- `docs/ARCHITECTURE.md`: how it's built
- `docs/SECURITY.md`: project-specific security rules
- `docs/design/DESIGN.md`: colors, type, spacing
- `docs/specs/`, `docs/decisions/`: feature specs and decision records

## Data sources
Government data is copied into our own tables by scheduled jobs, never fetched
per page view. Career data is from the O*NET Database by the U.S. Department
of Labor, Employment and Training Administration (USDOL/ETA), used under the
[CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/); Stepwell shows
a selection of it. O*NET is a trademark of USDOL/ETA. College data is from the
College Scorecard and EADA (U.S. Department of Education); more in
`docs/DATA_SOURCES.md`.

## Security
Report vulnerabilities privately through the repository's Security tab
("Report a vulnerability"), not in a public issue. See `.github/SECURITY.md`.

## License
[GNU AGPL-3.0](LICENSE). If you run a modified copy as a public website, you
must offer its source code to the people using it.
