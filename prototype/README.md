# Stepwell local prototype

From the repository root, run the following with Python 3 and Node 24.

```sh
cd prototype
node --test math.test.mjs
python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173 in a modern browser. No package install, accounts, database or API keys required. Stop with Ctrl+C. This standalone directory leaves the full Next.js app separate.

Start with Jordan, an Illinois public school junior interested in STEM and business, class of 2028. Edit the profile, save completed classes and a goal, and retake the quiz. Check off weekly actions and reload to verify persistence. Restore sample replaces the current plan. Browser local storage is unencrypted and shared by anyone using that browser profile on this origin. Use fictional data.

## Assumptions and limits

- GPA uses credit-weighted A/B/C/D/F points of 4/3/2/1/0. Honors adds 0.5, AP/IB/dual adds 1 except on F. No plus/minus, retake or district rules. The solver subtracts earned points from target points across all credits and divides by future credits. It rounds the required unweighted average up to hundredths and suggests a uniform whole letter grade.
- Each quiz choice adds three points to a path. Related interests add one. Ties use catalog order. Three paths map to illustrative degree or certificate types with constraint prompts. No campus availability, admission or affordability predictions.
- Four static records come from the repository's data/programs/federal.json and data/scholarships/private.json. Source check dates are inherited, not live verification. Matching uses grade, graduation cohort, location, STEM-related paths, time or GPA where applicable. Past fixed deadlines drop out. Rolling and recurring dates require confirmation. Unknown fees are not assumed free. Check all conditions on official sites.
- Weekly actions belong to the student and refresh on reload in a new Monday-start week. Due dates are planning suggestions. No notifications, applications, essay generation or external syncing.
