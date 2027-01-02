# stepwell

Helps students connect careers to programs and colleges using official U.S. data.
A free web app: interests, careers, programs, colleges, scholarships and a saved
plan, with no ads and no selling of student data. Built with Next.js, Supabase and
TypeScript.

## Phase 0 · local demo from a clean clone

The ten-student beta is on hold. See the [approval checklist, demo and legal facts](docs/PHASE_0.md) and [blank metrics sheet](docs/beta-metrics.csv). No live site or invitations are authorized.

Use Git, Node **24** and npm **11**. Use the repository clone below for the current catalog. The optional Phase 0 bundle is an earlier snapshot. If you already have this revision checked out, start at the install step in the project root. Keep this checkout free of Supabase environment settings for the demo. A cold install needs access to the npm registry.

```bash
git clone https://github.com/adhfult/stepwell.git stepwell
cd stepwell
npm ci --ignore-scripts --no-audit --no-fund
npm run demo
```

Open [Jordan’s saved plan](http://127.0.0.1:3210/demo) on this machine. No keys, account, Docker or .env file are needed. The demo uses a fixed sample week and starts with four candidates for three slots. It shares the fee display, action selector and checklist with the signed-in plan. Refresh resets the sample. The demo is available only in development.

To check it automatically, leave the server running and use a second terminal in the project root. Run `npm run demo:test` with Chromium at `/usr/bin/chromium`, or set `CHROMIUM_PATH` to the installed Chromium executable. Images go to `build/demo/`. Stop the server with Ctrl+C before a production build. The install skips lifecycle scripts, including optional developer Git hooks. Use `npm run prepare` only if you want those hooks.

## Optional local database

For the signed-in app, use a fresh local stack with Docker running and the Supabase CLI available via npx. Run in a POSIX shell. Keep local testing separate from any hosted project.

```bash
npm run db:start
npx supabase status
cp .env.example .env.local
```

Fill in only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the new file from the local API URL and publishable key. Never use a secret or service-role key here. Leave optional names commented. Test Turnstile keys are local only. On first initialization Supabase applies the migrations and `supabase/seed.sql`. The seed adds three fictional scholarships and configures the local importer role. It creates no logins or student records. Use `/demo` for the matching fictional student. Never load that seed into production.

```bash
npm run test:db
npm run dev -- --hostname 127.0.0.1
```

Visit [localhost](http://localhost:3000). The signed-in plan requires a valid local session. After stopping the web process, use `npm run db:stop` to stop the local stack. No database reset is needed for a fresh checkout.

## Checks

Run these in sequence. The planner and site share generated build files.

```bash
npm run check
npm run planner:test
npm run beta:test
npm run build
```

The browser suites require Chromium. The production build is local and does not deploy. With Gitleaks v8 installed, run `gitleaks dir . --redact` in a clean source tree and `gitleaks git . --redact` for the available history.

## Scholarship fees

The [January 2, 2027 fee review](data/scholarships/README.md) covers 283 scholarships. Official evidence supports 86 awards with no separate scholarship filing fee, including 14 confirmed on a second pass. The other 197 remain unknown and are excluded from no-fee results. Open the fee details on a scholarship or saved plan for the evidence and review date. The scholarship fee does not include college admission, tuition, testing, or other expenses.

The standalone planner reads the catalog at build time. A configured Supabase instance needs the plan and fees migration and the regular `official_list` import to reflect these amounts. A Git push alone does not update a database.

## Separate browser-only trial

The [earlier trial guide](docs/PRIVATE_BETA.md) covers a standalone server with fixed-choice reports. Its access codes do not protect Next.js or Supabase. Browser plans are separate from signed-in plans. The [Phase 0 checklist](docs/PHASE_0.md) governs this closed beta.

## Local student planner

After installation run `npm run planner` with Node 24 to try the standalone MVP on port 4174. Open `/gpa` for the cumulative calculator and target-grade solver. Compare 106 program examples, explore 18 competition leads and plan up to three weekly actions. Browse 302 historical high school opportunities, 92 later-stage references, 206 scholarship directories and 3,814 college listings. Verify dates and eligibility at each provider. No account or Supabase configuration is needed for this local version.

Open **Profile** to combine interests across 18 fields, choose a focus, add strengths and values, and preview your paths. A goal in your own words appears on Today. You can add your own first step or explore a suggestion for your plans after high school.

Use **Opportunities → This cycle** to compare current leads by profile fit or date. **Confirmed open** filters for recently verified provider windows. The December 29 reviews cover [114 directory leads](data/discovery/directory-review-2026-12-29.md) and [18 earlier checks](data/discovery/provider-review-2026-12-29.md). Availability changes with the local calendar. Use `npm run planner:review` for the offline provider review queue. Run `npm run planner:freshness` to compare the five saved source revisions with GitHub and generate a linked report. Run `npm run planner:providers` to check provider links and modification dates. GitHub Actions checks a rotating batch daily. See the [availability and fee review](data/discovery/follow-up-2026-12-29.md) and [how to maintain the current catalog](data/discovery/README.md).

See the [walkthrough and limits](planner/README.md) and [quality scorecard](docs/PLANNER_QUALITY.md). The [data access guide](docs/PLANNER_DATA_ACCESS.md) covers federal school profiles, local cost imports, source checks, school credit rules and pilot testing.

Without Supabase settings, the Next.js site serves the browser planner at routes including `/gpa`, `/programs` and `/opportunities`. The planner also works at `/local-planner` with a configured backend. Restart after editing planner code.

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
[GNU AGPL-3.0](LICENSE). Offer the corresponding source to users who interact with a modified version over a network, including closed beta participants.
