# Stepwell private beta

This is a supervised trial for a small invited group aged 13 and up. Use fictional information only. Arrange the necessary family, school and participant permissions before involving students. Stepwell has no age verification or individual identities. A shared code controls entry to the hosted pilot. Anyone who receives the code can join. Rotate it between cohorts and if forwarded. Use an identity-aware gateway as well if you need to restrict access to specific people.

The public repository and downloadable planner contain the planner logic and public listings. The beta service controls the live session and feedback channel. Publishing the HTML alone would omit both. The ordinary Next.js commands and the offline planner remain separate.

## Try the beta locally

Use Node 24 and an installed Chromium for the browser tests. Set `CHROMIUM_PATH` if needed. Run from the project root. The following creates a temporary private directory and a random code in this shell only. Keep the code private.

```sh
npm ci --ignore-scripts
npm run beta:test
export BETA_ORIGIN=http://127.0.0.1:3000 PORT=3000
export BETA_DATA_DIR="$(mktemp -d)"
export BETA_CODE="$(openssl rand -hex 16)"
printf '%s\n' "$BETA_CODE"
npm run beta
```

Open http://127.0.0.1:3000 and paste the code into the form. The HTTP mode only listens on loopback. Stop with Ctrl+C. In the same shell, run `npm run beta:report` to review the counts. Rebuild with `npm run beta:build` after code or data changes. For repeated local runs you can put the settings in an ignored, owner-only `.env.beta` file. Never place a code in a URL, commit, client variable or screenshot.

## Choose a host

| Option | Setup | Good fit |
|---|---|---|
| [Render web service](https://render.com/docs/web-services) | Connect the GitHub repo, select Docker, set the Dockerfile path to `./Dockerfile.beta` and attach a [persistent disk](https://render.com/docs/disks) at `/reports`. | Simple managed pilot with a single service and HTTPS. |
| [Railway service](https://docs.railway.com/guides/dockerfiles) | Connect the repo, set `RAILWAY_DOCKERFILE_PATH=Dockerfile.beta`, generate a domain and attach a [volume](https://docs.railway.com/guides/volumes) at `/reports`. | A team already using Railway or preferring its volume and domain controls. |
| Existing school or organization server | Run the container behind its HTTPS reverse proxy and optionally its access controls. Restrict direct access to the container port. | An organization with approved hosting, IT staff and a retention policy. |

Check current pricing, storage permissions, logging, region and youth-data requirements with the provider. Persistent disks and host shell access may require a paid plan. A static site or an ephemeral function cannot run this service as designed.

## Configure a live service

1. Use a dedicated HTTPS origin and one always-on instance. For Docker, build from the repository root with `docker build -f Dockerfile.beta -t stepwell-beta .`. For a Node host, use Node 24, build with `npm ci --include=dev --ignore-scripts && npm run beta:build` and start with `npm run beta`.
2. Set `BETA_ORIGIN` to the exact external origin, for example `https://beta.example.org`, with no trailing slash. Set `BETA_CODE` as a runtime secret generated with `openssl rand -hex 16`. The server accepts 24–128 letters, digits, hyphens or underscores. Missing settings prevent startup. The initial deployment may need a restart once the host assigns its domain.
3. Set `BETA_DATA_DIR` to the absolute private path of a persistent, writable volume. The image uses `/reports` and runs as the Node user, UID 1000. Confirm that the mounted directory is writable by that user and restricted to the operator. Use a subdirectory with the correct owner if needed. Never expose this directory as a web root.
4. Route HTTPS to the service's `PORT` (default 3000), preserve the external Host and Origin headers and pass cookies through. Force HTTPS at the edge. Disable caching, request-body logging, URL tracking, third-party scripts and session recording. Set a provider log and backup retention policy. Use `GET /healthz` for the health check (204). No public report reader exists.
5. Open a private window on a phone and a computer. Verify a wrong code fails, a valid code reaches the choice screen and End session returns to the gate. Submit a test report, check it on the host, restart the service and confirm the count persists. Confirm the invite gate is back. Clear test counts before inviting anyone. Share the link and code privately through separate approved channels.

## Data and operations

- **Plans** stay in page memory. A refresh or closing the page loses the plan. End session clears the session cookie and signals other open beta tabs in browsers supporting BroadcastChannel. Close every private window when done. Browsers, printouts and downloaded files can retain information independently. The offline planner uses tab storage and has an optional Remember setting.
- **Access** uses a two-hour HttpOnly SameSite=Strict cookie, Secure on HTTPS. Sessions are in process memory. Restarting invalidates them for subsequent requests. A loaded page can keep working locally. There is a shared limit of 60 join attempts per minute and 30 submissions per session. An individual code holder cannot be revoked separately.
- **Feedback** is optional. Testers choose a page issue or use **Report this listing** on cards, including under **Preparation and next steps** and **Eligibility, fees and sources**. A personal source check stays in the plan. A submitted report increments a SQLite count for the UTC day, page, fixed issue and optional public listing ID. The service accepts no free text, student fields or arbitrary listing IDs. The app stores no IP, device or session identifier in the counts. The hosting provider may process network metadata.
- **Review** from the private service shell with `node planner/beta-store.mjs` or `docker exec CONTAINER_NAME node planner/beta-store.mjs`. One person can submit several reports. A small group can make even aggregate reports sensitive. Keep reports private. Compare reported errors against official sources before changing catalog data. Feedback does not automatically change listings.
- **Retention** covers the most recent 30 UTC calendar days. Cleanup runs hourly while the server runs, on startup and when opening a report. To erase all counts deliberately, run `node planner/beta-store.mjs --delete-all` on the host with the correct volume configured. Handle backups and logs separately. Shut down the pilot, revoke the code and remove the volume and test exports when the review is complete.

## First pilot

Start with one facilitator rehearsal, then invite a small group in batches. Ask each tester to choose a sample or a blank plan, try a GPA target, explain a match, check a provider date and fee, and choose one weekly action. Watch where they need help. Use the [pilot worksheet](../planner/pilot.html) for observations without names or school records. Pause testing if anyone sees another person’s plan or a report contains unexpected data. Review the top issues before expanding.
