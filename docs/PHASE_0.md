# Stepwell • closed beta approval packet

**Decision pending. Keep invitations on hold.** Ten places, invite only. This packet covers the signed-in Next.js product. Earlier launch and standalone trial notes do not authorize a launch. No student has validated the flow yet.

## Local walkthrough • 6 minutes

Run the [clean setup](../README.md) ahead of the walkthrough. Use only Jordan’s fictional data. This is a staff rehearsal. Keep the walkthrough separate from the unassisted student task.

| Time | Show | Check |
|---|---|---|
| 0–1 min | Open `http://127.0.0.1:3210/demo`. Jordan is a Class of 2028 STEM and business student. | This is a preloaded saved plan for a fixed sample week. The awards are fictional. |
| 1–2 min | Compare the three saved scholarships. | Data Science warns that the fee is unknown. Business explicitly records zero. Engineering shows $12.50 and advises verification. The fee is distinct from the award amount. |
| 2–3 min | Read the actions aloud. | One personal step and three saved scholarships yield only three visible steps. The unknown fee prompts a sponsor check. |
| 3–4 min | Use **Mark done** three times. | The count reaches 3 of 3. No fourth task replaces a completion. No application or payment occurs. |
| 4–5 min | Use **Undo** once. Narrow the window to 360 pixels. | Two remain complete. Read the warning and reach the controls without horizontal scrolling. |
| 5–6 min | Refresh. | This sample resets. In the account plan, completions persist. Listing reviews renew Monday in US Eastern time. Personal steps stay done until undone. |

**Screenshot list.** Run `npm run demo:test` with the development server running. In `build/demo/` capture `plan.png` for the three fee states and initial checklist, `complete.png` for the full checklist after completion and `phone.png` for the narrow layout after undo. Never capture a student profile or dashboard with real data.

The demo uses in-memory state and the same checklist and fee components as the account plan. The optional SQL seed supplies just the fictional catalog. The signed-in plan reads current records and excludes removed and expired listings from new reviews. Completed actions take priority, followed by earlier deadlines and personal steps. At equal urgency unreviewed listings get a turn before previous reviews. A fresh week can have fewer than three actions. The development route cannot validate auth, email delivery or session persistence.

## Facts the owner must supply

All four tokens remain open in `src/lib/legal/details.ts`. Do not publish the drafts. Update the rendered pages and matching files in `docs/legal/` together after review.

| Placeholder | Exact decision or fact required | Used by |
|---|---|---|
| `[CONTACT EMAIL]` | One monitored address authorized for student support, privacy requests, parent inquiries and terms questions. Confirm who responds. | Privacy and Terms |
| `[EMAIL PROVIDER]` | Exact public service name of the chosen transactional mail processor. Confirm whether it sends invites as well as confirmation and recovery mail. | Privacy |
| `[STATE]` | Full name of the US state whose law the operator and legal reviewer approve for the terms. | Terms |
| `[EFFECTIVE DATE]` | Approved calendar date on which these specific policy versions take effect. The code currently shares one date. | Privacy and Terms |

Have the owner confirm the operating entity, student locations, 13+ age policy and any parent or school permission requirements with a qualified reviewer. Reconcile the drafts with actual hosting, mail, support, bot checks, invitation and metrics data flows. Privacy currently names Vercel, Supabase and Cloudflare and limits the stated email purposes. Verify account removal, backup expiry, log retention and the promised 12-month inactivity cleanup for scholarship answers and grades. Confirm an appropriate retention period and access rules for the metrics sheet. Check both rendered pages for bracketed text and require `placeholdersLeft()` to return an empty list before invitations.

## Proposed production checklist • no services provisioned

Each box needs an owner and evidence before approval. Record the result privately. No service, budget or vendor is approved by this document.

- [ ] **Access.** Protect the whole site at the host or gateway, including preview addresses, direct hostnames, static planner routes, `/local-planner` and `/opportunities`. Disable public Supabase signup. Define ten revocable, expiring, single-use invitations tied to the approved recipients. Require the age check before account activation. Verify direct signup is blocked, an invited participant can sign in, and expired or revoked invitations fail. A shared link and the standalone trial server cannot enforce this for Next.js.
- [ ] **Domain and host.** Confirm ownership, renewal cost, DNS, HTTPS, canonical hostname, private preview protection and rollback. Ensure the source offer for modified network use under AGPL-3.0 is available to participants. Keep O*NET attribution and the license link.
- [ ] **Production Supabase.** Approve a separate project and region, least-privilege admin access with MFA, private secrets, and exact auth redirect URLs. Review migrations and import only approved real records. Exclude local seed and test credentials. Exercise pgTAP against a matching local Supabase stack, then verify the authorized account flow, including cross-user isolation, save, reload, completion, undo and sign-out, before real use.
- [ ] **Mail.** Approve the provider, sender identity, monitored reply address, SMTP credentials, SPF, DKIM, DMARC, quotas, bounces and delivery of invite, confirmation and recovery links. Check link expiry and redirects through the private gate.
- [ ] **Turnstile.** Restrict production site keys to approved hosts. Store the secret with Supabase Auth. Verify server enforcement, retry and accessible fallback on all protected flows. Reject test settings in production.
- [ ] **Rate limits.** Document Auth and email quotas, cooldowns and limits on login, recovery, invite redemption and writes. Check a class sharing an IP can access the product. Verify throttling, retry messaging and operator lockout recovery.
- [ ] **Backups.** Approve recovery goals, encryption, retention, restore owner and a restore rehearsal in isolation. Supabase Pro includes seven days of daily database backups. Check separate file coverage, deletion timelines and whether offsite copies are necessary.
- [ ] **Monitoring.** Assign an incident owner. Test alerts for downtime, errors, mail failures, failed jobs, stale listings, backup failures and spend. Keep credentials, raw student details, grades and form contents out of logs. Document a pause and rollback plan.
- [ ] **Catalog and privacy.** Review dated leads with `npm run planner:review` and confirm official sources before the trial. Only explicit sponsor evidence can establish zero fees. Finish all legal checks above. Approve the support process and data handling.
- [ ] **Decision.** Record approval for the stack and monthly ceiling separately from authorization to invite ten students. Track both as pending. Pause immediately for privacy or access-control incidents.

### Budget for review

Illustrative USD figures for one project and one deploying seat. Checked provider pages on January 1, 2027. Confirm pricing, usage limits and eligibility at approval. Allowances are estimates.

| Item | Monthly USD | Basis |
|---|---:|---|
| [Vercel Pro](https://vercel.com/docs/plans/pro) | $20 | Base plan. Check [Hobby terms](https://vercel.com/legal/terms) before assuming a free alternative. |
| [Supabase Pro](https://supabase.com/pricing) | $25 | One Micro project with compute credit, including [daily backups](https://supabase.com/docs/guides/platform/backups). |
| [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/plans/) | $0 | Free plan for the proposed volume. |
| Transactional email | $0–20 | Allowance pending provider and sending limits. |
| Monitoring | $0–10 | Allowance for basic alerts. |
| Additional backup storage | $0–5 | Allowance if required. |

**Budget estimate of $45–80 per month plus $10–30 per year for a domain.** Excludes taxes, overages, paid access protection add-ons, legal review and labor. Confirm that the chosen private gate covers ten external participants and quote it separately if needed. Set spend alerts and review the first bill. Phase 0 spend is $0.

## Validation after explicit approval

**Can students find a useful next step on their own?** Use the neutral prompt “Find one thing you could realistically do this week and tell me why it would help.” Allow five minutes without coaching. Count independent success only when the student identifies a specific feasible action and explains its value without hints. Record **Helped** if guidance was necessary, **No** if they could not identify one and **Yes** for independent success. Track checklist completion separately. Report counts out of observed students, signups and invitations with their denominators. A missing observation is unknown.

Use a private copy of [the blank ten-slot CSV](beta-metrics.csv) only after approval. Keep any invite mapping separate. Never commit filled data. Do not record names, email addresses, birth dates, grades, tokens, plan text or support messages. Use Eastern calendar dates in YYYY-MM-DD format. Leave unobserved cells blank.

| Field | First event to record |
|---|---|
| Invite | Approved invitation sent. A reserved slot is not an invitation. |
| Signup | Student completes verified sign-in. |
| Profile complete | Student saves the required profile fields. |
| Plan saved | Student saves a listing or personal step to their account plan. |
| Weekly action done | Student marks at least one weekly action complete. |
| Week 2 return | First active visit 7–13 calendar days after signup, inclusive. Evaluate only after the window closes. |
| Independent step | Yes, Helped or No under the five-minute prompt. |
| Support issues | Count distinct issues, use 0 only after confirming none. Use a broad category such as access, profile, matching, fees, plan, accessibility or other. |
