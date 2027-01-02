import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright-core";
import axe from "axe-core";
import { start } from "./serve.mjs";

test("local planner in Chromium", async (t) => {
  const server = start(0);
  t.after(() => server.close());
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium" });
  t.after(() => browser.close());
  const context = await browser.newContext();
  const page = await context.newPage();
  // Evaluate a known application cycle. Separate unit tests advance through expiry.
  await page.clock.setFixedTime(new Date("2026-12-29T12:00:00Z"));
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    if (!req.url().startsWith(base + "/")) errors.push(req.url());
  });
  page.on("response", (res) => {
    if (!res.ok()) errors.push(res.url());
  });
  const navigate = async (hash) => {
    await page.goto(base + "/#" + hash);
    await page.waitForFunction((h) => document.title.startsWith(h + " |"), hash === "Plan" ? "My plan" : hash);
  };
  const collection = page.getByLabel("Collection", { exact: true });
  const button = (name) => page.getByRole("button", { name, exact: true });
  await t.test("static server exposes only local build files", async () => {
    const response = await fetch(base);
    assert.match(response.headers.get("content-security-policy"), /default-src 'none'/);
    assert.equal((await fetch(base + "/package.json")).status, 404);
    assert.equal((await fetch(base, { method: "POST" })).status, 403);
  });
  for (const width of [320, 1280]) {
    await t.test("layout, keyboard and accessibility at " + width + " px", async () => {
      await page.setViewportSize({ width, height: 850 });
      const issues = [];
      for (const hash of [
        "Welcome",
        "Today",
        "Academics",
        "Explore",
        "Quiz",
        "Programs",
        "Opportunities",
        "Directory",
        "Colleges",
        "Plan",
        "Profile",
        "Start",
        "Privacy",
        "Terms",
      ]) {
        if (hash === "Welcome") {
          await page.goto(base);
          await page.getByText("Plan your next step", { exact: true }).waitFor();
        } else await navigate(hash);
        assert.equal(await page.locator("h1").count(), 1, hash);
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow > 0) issues.push({ hash, overflow });
        if (!(await page.evaluate(() => !!window.axe))) await page.evaluate(axe.source);
        const violations = await page.evaluate(async () => {
          const result = await window.axe.run(document, {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
          });
          return result.violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]);
        });
        if (violations.length) issues.push({ hash, violations });
      }
      assert.deepEqual(issues, []);
      await navigate("Today");
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => document.activeElement.innerText), "Create my own plan");
    });
  }
  await t.test("solver, custom weights, course changes and persistence", async () => {
    await navigate("Academics");
    assert.match(await page.locator(".desktop").innerText(), /3.80/);
    await page.getByLabel("Target", { exact: true }).fill("4");
    assert.match(await page.locator(".desktop").innerText(), /out of reach/);
    await page.getByText("School rules and study time").click();
    await page.getByLabel("AP bonus").fill("0");
    assert.equal(await page.locator("#calculator strong").last().innerText(), "3.58");
    await button("Add planned class").click();
    await page.getByPlaceholder("Course title").and(page.locator(":placeholder-shown")).fill("Geometry");
    await button("Save academics").click();
    await page.getByText("Saved to your plan").waitFor();
    await page.reload();
    assert.equal(await page.getByLabel("Target", { exact: true }).inputValue(), "4");
    await page.locator(".courseRow summary").filter({ hasText: "Geometry" }).click();
    await button("Remove Geometry").click();
    await button("Save academics").click();
  });
  await t.test("quiz, save, follow saved record and review eligibility", async () => {
    await navigate("Quiz");
    for (let i = 0; i < 8; i++) await page.locator(".answer").first().click();
    await page.waitForURL("**/#Explore");
    assert.equal(await page.locator("article").count(), 3);
    await navigate("Opportunities");
    await collection.selectOption("Profile matches");
    const item = page.locator("article").first();
    const title = await item.locator("h2").innerText();
    await item.getByRole("button", { name: "Save", exact: true }).click();
    await navigate("Plan");
    await page.getByText("Record a personal source check").first().click();
    await button("Changed or unavailable").first().click();
    await page.getByText("You flagged a change").first().waitFor();
    await page.reload();
    await page.getByText("You flagged a change").first().waitFor();
    await page.getByText("Record a personal source check").first().click();
    await button("Clear check").first().click();
    await page.getByRole("link", { name: title, exact: true }).click();
    await page.waitForURL("**/#Opportunities/*");
    assert.match(await page.locator("article").filter({ hasText: title }).first().innerText(), /Source checked/);
    await page.locator("summary").filter({ hasText: "Filters and sort" }).click();
    await page.getByLabel("No fee in record").check();
    assert.ok(await page.locator("article").count());
    assert.equal(await page.locator("article").filter({ hasText: "Unverified" }).count(), 0);
  });
  await t.test("inspect official scholarship fee evidence and filter out unresolved fees", async () => {
    await collection.selectOption("All records");
    const search = page.getByLabel("Search opportunities");
    await search.fill("QuestBridge");
    const award = page.locator("#pv-questbridge-national-college-match");
    await award.locator("summary").filter({ hasText: "Fee verified" }).click();
    assert.match(await award.innerText(), /No application fee/);
    const source = award.locator("details[open] a").first();
    assert.equal(new URL(await source.getAttribute("href")).hostname, "www.questbridge.org");
    const free = page.getByLabel("No fee in record");
    if (!(await free.isVisible())) await page.getByText("Filters and sort", { exact: true }).click();
    await free.check();
    assert.equal(await award.count(), 1);
    await search.fill("Coca-Cola");
    assert.equal(await page.locator("#pv-coca-cola-scholars").count(), 0);
    await free.uncheck();
    const other = page.locator("#pv-coca-cola-scholars");
    assert.match(await other.innerText(), /Application fee unknown/);
    await other.locator("summary").filter({ hasText: "Fee not disclosed" }).click();
    assert.match(await other.innerText(), /foundation/i);
  });
  await t.test("save a program, compare cost and reopen the source record", async () => {
    await navigate("Programs");
    const item = page.locator("article").first();
    const title = await item.locator("h2").innerText();
    await item.getByRole("button", { name: "Save", exact: true }).click();
    await navigate("Plan");
    await page.getByLabel("Estimated annual net cost ($)").fill("12500");
    await button("Update cost").click();
    await page.reload();
    await page.getByRole("cell", { name: /\$12,500 a year/ }).waitFor();
    await page.getByRole("link", { name: title, exact: true }).click();
    await page.waitForURL("**/#Programs/*");
    const saved = page.locator("article").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
    assert.match(await saved.innerText(), /\$12,500 a year/);
  });
  await t.test("find a paid placement, save across pages and look up a local foundation", async () => {
    await navigate("Opportunities");
    await collection.selectOption("All records");
    await page.locator("summary").filter({ hasText: "Filters and sort" }).click();
    await page.getByLabel("Participation or tuition covered").check();
    assert.match(await page.getByRole("status").filter({ hasText: "results" }).innerText(), /38 results/);
    await page.getByLabel("Participation or tuition covered").uncheck();
    await page.getByLabel("Deadline window").selectOption("Within 30 days");
    await page.getByLabel("Sort by").selectOption("Nearest deadline");
    assert.match(await page.locator("article").first().innerText(), /2026-12-31/);
    await page.getByLabel("Deadline window").selectOption("Any deadline");
    await button("Show 8 more").click();
    assert.equal(await page.locator("article").count(), 16);
    await page.getByLabel("Listed location").selectOption("OH");
    await page.getByLabel("Search opportunities").fill("high school tech");
    await page.getByLabel("Paid experiences").check();
    const item = page.locator("#oh-high-school-tech-internship");
    await item.locator("summary").click();
    assert.match(await item.innerText(), /Ohio high school students/);
    const title = await item.locator("h2").innerText();
    await item.getByRole("button", { name: "Save", exact: true }).click();
    await navigate("Plan");
    await page.getByRole("link", { name: title, exact: true }).click();
    await page.waitForURL("**/#Opportunities/oh-high-school-tech-internship");
    assert.equal(await page.locator("article").first().getAttribute("id"), "oh-high-school-tech-internship");
    await page.locator("summary").filter({ hasText: "Filters and sort" }).click();
    await button("Reset filters").click();
    assert.equal(await item.count(), 0);
    await page.getByText("Find local scholarship directories").click();
    await page.getByLabel("Directory state").selectOption("CA");
    await page.getByLabel("Local foundations by county").selectOption("06045");
    assert.match(await page.locator("article").first().innerText(), /Mendocino/);
    await button("Colleges").click();
    assert.equal(await page.getByLabel("Local foundations by county").count(), 0);
    assert.match(await page.locator("article").first().innerText(), /CA \/ College/);
    assert.equal(
      await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]).includes("06045")),
      false,
    );
  });
  await t.test("college search and later-stage aid stay separate from current recommendations", async () => {
    await navigate("Programs");
    await page.getByText("Find more colleges and campus scholarships").click();
    await page.getByLabel("College name or website").fill("Pomona");
    await page.getByLabel("Has a scholarship page in Stepwell").check();
    const pomona = page.getByRole("link", {
      name: /Scholarships at California State Polytechnic University-Pomona/,
    });
    assert.equal(await pomona.getAttribute("href"), "https://www.cpp.edu/financial-aid/scholarships/");
    await navigate("Opportunities");
    await collection.selectOption("After high school");
    await page.locator("summary").filter({ hasText: "Filters and sort" }).click();
    await page.getByLabel("Education stage").selectOption("College");
    await page.getByLabel("Search opportunities").fill("TEACH Grant");
    const grant = page.locator("#us-teach-grant");
    assert.match(await grant.innerText(), /loan with interest/);
    const title = await grant.locator("h2").innerText();
    await grant.getByRole("button", { name: "Save", exact: true }).click();
    await navigate("Plan");
    await page.getByRole("link", { name: title, exact: true }).click();
    await page.waitForURL("**/#Opportunities/us-teach-grant");
    assert.equal(await collection.inputValue(), "After high school");
    await collection.selectOption("Profile matches");
    assert.equal(await grant.count(), 0);
  });
  await t.test("federal profile, local CSV, suppressed values and clearing on exit", async () => {
    await navigate("Colleges");
    await page.getByLabel("State in federal records").selectOption("IL");
    await page.getByLabel("College name or website").fill("DuPage");
    assert.match(await page.getByRole("link", { name: /NCES costs/ }).getAttribute("href"), /id=144865$/);
    await page.getByText("Import tuition, aid and completion data").click();
    const upload = page.getByLabel("Institution CSV", { exact: true });
    await upload.setInputFiles({
      name: "test.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "UNITID,INSTNM,STABBR,TUITIONFEE_IN,PCTPELL,C150_L4\n144865,College of DuPage,IL,1234,PrivacySuppressed,0.34",
      ),
    });
    await page.getByText("1 matched.", { exact: false }).waitFor();
    const details = await page.locator("article").innerText();
    assert.match(details, /\$1,234/);
    assert.match(details, /Unavailable/);
    assert.match(details, /34%/);
    await navigate("Today");
    await navigate("Colleges");
    assert.equal(await page.getByText("Clear imported figures").count(), 0);
  });
  await t.test("online experience filter and local job directory links", async () => {
    await navigate("Opportunities");
    await collection.selectOption("Profile matches");
    await page.getByText("Find internships and research").click();
    await page.getByRole("button", { name: /^Online \(/ }).click();
    assert.equal(await page.locator("article").count(), 1);
    assert.equal(await page.locator("article").getAttribute("id"), "us-cdc-online-summer-course");
    assert.match(
      await page.getByRole("link", { name: /CareerOneStop youth/ }).getAttribute("href"),
      /careeronestop.org/,
    );
  });
  await t.test("saved subject requirements round-trip into the print summary", async () => {
    await navigate("Academics");
    await button("Add subject requirement").click();
    await page.getByLabel("School source name or URL").fill("Fictional handbook");
    await page.getByLabel("Subject name").fill("Math");
    await page.getByLabel("Required credits", { exact: true }).fill("3");
    await page.getByLabel("Minimum grade").selectOption("C");
    for (const course of ["Algebra II", "Statistics"])
      await page.getByLabel("Subject for " + course).selectOption({ label: "Math" });
    await page.getByText("Still needed after plan 1", { exact: true }).waitFor();
    await button("Save academics").click();
    await page.getByText("Saved to your plan").waitFor();
    await page.reload();
    await page.getByText("Completed 1 · Projected 2").waitFor();
    await navigate("Plan");
    await page.getByText(/1 remaining after plan/).waitFor();
  });
  await t.test("onboarding, time limit, task history, remember and erase", async () => {
    await navigate("Start");
    await page.getByLabel(/Nickname/).fill("Taylor");
    await page.getByLabel(/Planning time/).fill("10");
    await page.getByLabel(/Remember this plan/).check();
    await button("Create my plan").click();
    await page.waitForURL("**/#Today");
    await page.getByText("Your week, Taylor").waitFor();
    assert.ok((await page.locator(".task").count()) <= 2);
    await page.getByRole("checkbox").first().check();
    await page.reload();
    await page.locator(".completed").waitFor();
    await navigate("Plan");
    await button("Undo").click();
    await navigate("Today");
    await page.getByText("Change action").first().click();
    await button("Snooze to next week").first().click();
    await navigate("Plan");
    await page.getByText(/Snoozed on/).waitFor();
    await navigate("Profile");
    assert.equal(await page.evaluate(() => localStorage.length), 1);
    const second = await page.context().newPage();
    await second.goto(base);
    await second.getByText("Your week, Taylor").waitFor();
    page.once("dialog", (dialog) => dialog.accept());
    await button("Clear planner data").click();
    await page.waitForURL("**/#Today");
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    await second.getByText("Explore Jordan’s sample").waitFor({ timeout: 5000 });
    await second.close();
  });
  await t.test("calculator, saved history, navigation and reset on a phone", async () => {
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto(base + "/gpa");
    await button("Start with blank grades").click();
    await button("Add prior GPA").click();
    await page.getByLabel("GPA credits").fill("6");
    await page.getByLabel("Unweighted GPA", { exact: true }).fill("3");
    await page.getByLabel("Weighted GPA (optional)", { exact: true }).fill("3.5");
    await button("Add another term").click();
    await page.getByLabel("GPA credits").last().fill("2");
    await page.getByLabel("Unweighted GPA", { exact: true }).last().fill("4");
    assert.deepEqual(await page.locator("#calculator strong").allTextContents(), ["3.25", "3.63"]);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await button("Save GPA and classes").click();
    await page.reload();
    await button("Remove summary 2").click();
    assert.equal(await page.locator("#calculator strong").first().innerText(), "3.00");
    await button("Undo unsaved edits").click();
    await page.getByRole("link", { name: "Transcript", exact: true }).click();
    await button("Add finished class").click();
    await page.getByPlaceholder("Course title").fill("Art");
    await button("Save academics").click();
    await page.getByRole("link", { name: "Today", exact: true }).click();
    assert.equal(await page.locator(".snapshot .big").innerText(), "3.33");
    await page.getByRole("link", { name: "Cumulative GPA calculator" }).click();
    await page.getByRole("heading", { name: "Cumulative GPA calculator" }).waitFor();
    assert.equal(await page.getByLabel("GPA credits").count(), 2);
  });
  await t.test("catalog links, program comparison, saved competitions and alias routes", async () => {
    await page.goto(base + "/programs");
    await button("Top matches").click();
    assert.ok((await page.locator("article").count()) <= 8);
    await button("All programs").click();
    await page.getByText("Filter by field, route or location").click();
    await page.getByLabel("Program location").selectOption("GA");
    assert.equal(await page.locator("article").count(), 2);
    await page.locator("article").first().getByRole("button").click();
    await page.locator("article").last().getByRole("button").click();
    await page.getByText("Compare saved programs").first().click();
    await page.getByRole("region", { name: "Program comparison" }).waitFor();
    assert.equal(await page.getByRole("columnheader").count(), 3);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await page.getByRole("link", { name: "Computer Science", exact: true }).click();
    await page.locator("article").first().locator("summary").click();
    await page.getByText("Explore engineering opportunities").first().click();
    assert.equal(await page.getByRole("combobox", { name: "Subject", exact: true }).inputValue(), "Engineering");
    await collection.selectOption("Competitions");
    await page.getByLabel("Search opportunities").fill("Wharton");
    await page.locator("article").getByRole("button", { name: "Save", exact: true }).click();
    await navigate("Plan");
    await page.getByRole("link", { name: /Wharton Global/ }).click();
    await page.waitForURL("**/#Opportunities/challenge-wharton");
    assert.match(await page.locator("article").first().innerText(), /Wharton/);
    await page.goto(base + "/internships");
    assert.equal(await page.getByLabel("Opportunity type").inputValue(), "Internship");
    await page.goto(base + "/scholarships");
    assert.equal(await page.getByLabel("Opportunity type").inputValue(), "Funding");
    await page.getByRole("button", { name: "Research (11)" }).click();
    assert.match(await page.getByRole("status").innerText(), /11 results/);
    await page.goto(base + "/#missing");
    await page.getByRole("heading", { name: "Page not found" }).waitFor();
  });
  await t.test("current programs, source evidence, saved links and future starts", async () => {
    await navigate("Programs");
    await page.getByRole("link", { name: /Browse .* dated programs/ }).click();
    await page.getByRole("button", { name: /Organizer signups/ }).click();
    await page.getByLabel("Find a program or sponsor").fill("Chicago");
    const chicago = page.locator("#cycle-cocoa-chicago");
    assert.match(await chicago.innerText(), /2027-01-17/);
    assert.match(await chicago.innerText(), /No cutoff listed/);
    await chicago.getByText("Eligibility, fees and sources").click();
    assert.match(await chicago.innerText(), /Ages 13–18/);
    assert.match(await chicago.innerText(), /Hack Club explicitly offers free signup/);
    assert.match(await chicago.innerText(), /Reviewed 2026-12-29/);
    await chicago.getByRole("button", { name: "Save", exact: true }).click();
    await navigate("Plan");
    await page.getByRole("link", { name: /Cocoa website workshop/ }).click();
    await page.reload();
    await chicago.waitFor();
    await page.getByRole("button", { name: /Opening later/ }).click();
    assert.ok((await page.locator("article").count()) >= 2);
    await button("Reset search").click();
    await page.getByLabel("Find a program or sponsor").fill("LaunchX");
    const launch = page.locator("article").first();
    for (const date of ["2027-01-21", "2027-03-04", "2027-03-31"])
      assert.ok((await launch.innerText()).includes(date));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await page.getByText("Filter dates and subjects").click();
    await page.getByLabel("Timing or evidence").selectOption("Confirmed open");
    assert.match(await launch.innerText(), /Confirmed open/);
    await page.getByLabel("Find a program or sponsor").fill("Hagan Scholarship");
    assert.equal(await page.locator("article").count(), 0);
    await page.getByLabel("Timing or evidence").selectOption("Upcoming");
    assert.match(await page.locator("article").first().innerText(), /2027-01-15/);
  });
  await t.test("saved counts include dates, competitions and profile matches", async () => {
    await collection.selectOption("All records");
    await page.getByLabel("Search opportunities").fill("High School Tech");
    await page
      .locator("#oh-high-school-tech-internship")
      .getByRole("button", { name: "Save", exact: true })
      .click();
    await collection.selectOption("Saved");
    const count = await page.locator("article").count();
    assert.equal(count, 3);
    const counter = page.getByRole("status").filter({ hasText: "result" });
    assert.equal(await counter.innerText(), count + " results / " + count + " records");
    const search = page.getByLabel("Search opportunities");
    for (const query of ["Cocoa Chicago", "Wharton Global", "High School Tech"]) {
      await search.fill(query);
      assert.match(await counter.innerText(), /^1 result \//);
      assert.equal(await page.locator("article").count(), 1);
    }
    await search.fill("unmatched keyword");
    await page.getByText("No matches.", { exact: false }).waitFor();
    await button("Clear search").click();
    assert.equal(await page.locator("article").count(), count);
  });
  await t.test("dated shortlist, local checks and recovery of a hidden listing", async () => {
    await navigate("Today");
    await navigate("Opportunities");
    await page.getByLabel("Order dated opportunities").selectOption("Profile shortlist");
    await page.getByText("Filter dates and subjects").click();
    await page.getByLabel("Listed in IL").check();
    const chicago = page.locator("#cycle-cocoa-chicago");
    assert.match(await chicago.innerText(), /Listed in IL/);
    assert.equal(await page.locator("article .warning").filter({ hasText: "Listed grades" }).count(), 0);
    await chicago.getByText("Record a personal source check").click();
    await chicago.getByRole("button", { name: "Changed or unavailable" }).click();
    await page.reload();
    await page.getByRole("button", { name: /Review flagged listings/ }).click();
    assert.match(await chicago.innerText(), /You flagged a change/);
    await chicago.getByText("Record a personal source check").click();
    await chicago.getByRole("button", { name: "Clear check" }).click();
    await button("Reset search").click();
    await page.getByLabel("Find a program or sponsor").fill("Cocoa Chicago");
    assert.equal(await page.locator("article").count(), 1);
    await page.getByLabel("Find a program or sponsor").fill("Workhorse");
    assert.match(await page.locator("article").innerText(), /Listed grades 12/);
    await page.getByLabel("Order dated opportunities").selectOption("Profile shortlist");
    assert.equal(await page.locator("article").count(), 0);
    await button("Show all current dates").click();
    await page.getByLabel("Order dated opportunities").selectOption("Earliest date");
    assert.match(await page.locator("article").first().innerText(), /2026-12-31/);
    const seed = page.locator("#cycle-seed-scholars-program");
    assert.doesNotMatch(await seed.innerText(), /2027-01-19/);
    assert.match(await seed.innerText(), /\$75 nonrefundable/);
    await page.getByRole("button", { name: /Confirmed open \(/ }).click();
    await page.getByLabel("Find a program or sponsor").fill("Rockefeller Jumpstart");
    const jump = page.locator("#cycle-rockefeller-jumpstart");
    assert.match(await jump.innerText(), /5 p.m. ET/);
    await jump.getByText("Eligibility, fees and sources").click();
    assert.match(await jump.innerText(), /No application fee/);
    assert.match(
      await jump.getByRole("link", { name: /Provider details/ }).getAttribute("href"),
      /labjumpstartfaqs/,
    );
    await page.getByLabel("Find a program or sponsor").fill("Diana Award");
    assert.equal(await page.locator("article").count(), 0);
    await page.getByText("Filter dates and subjects").click();
    await page.getByLabel("Timing or evidence").selectOption("Unavailable");
    const unavailable = page.locator("#cycle-the-diana-award");
    assert.match(await unavailable.innerText(), /administration/);
    assert.doesNotMatch(await unavailable.innerText(), /2027-01-08/);
  });
  await t.test(
    "custom goals, pinned paths and strengths persist and changing a step resets its completion",
    async () => {
      await navigate("Start");
      await page.getByLabel(/Nickname/).fill("Jo");
      await page
        .getByRole("combobox", { name: "After high school", exact: true })
        .selectOption("Create or perform");
      await page.getByLabel("A goal in your own words").fill("Play in a jazz ensemble");
      await page.getByLabel("My first step this week").fill("Plan a short audition");
      for (const label of [
        "Business",
        "Music & performing arts",
        "Performing",
        "Writing",
        "Creativity",
        "Workshop",
      ]) {
        await page.getByRole("checkbox", { name: label, exact: true }).check();
      }
      await page.getByLabel("Show this interest first").selectOption("Music & performing arts");
      const preview = page.getByRole("complementary", { name: "Preview and save" });
      assert.match(await preview.locator("li").first().innerText(), /Live performance/);
      await button("Create my plan").click();
      await page.getByText("Play in a jazz ensemble").waitFor();
      await page.getByRole("checkbox", { name: "Complete task, Plan a short audition" }).check();
      await page.reload();
      await navigate("Profile");
      assert.equal(await page.getByLabel("Show this interest first").inputValue(), "Music & performing arts");
      assert.equal(await page.getByLabel("Performing", { exact: true }).isChecked(), true);
      await page.getByLabel("My first step this week").fill("Find an open mic");
      await button("Save profile").click();
      assert.equal(
        await page.getByRole("checkbox", { name: "Complete task, Find an open mic" }).isChecked(),
        false,
      );
      await navigate("Explore");
      assert.match(await page.locator("article h2").first().innerText(), /Live performance/);
      await page.getByRole("link", { name: "Find music & performing arts programs" }).click();
      await page.getByRole("heading", { name: "Theatre", exact: true }).waitFor();
      await navigate("Profile");
      await page.getByLabel("Music & performing arts", { exact: true }).uncheck();
      assert.equal(await page.getByLabel("Show this interest first").inputValue(), "");
    },
  );
  await t.test("bad local data is recoverable without displaying it", async () => {
    await navigate("Today");
    await page.evaluate(() => localStorage.setItem("stepwell.planner.2", "bad payload"));
    await page.reload();
    await page.getByRole("alert").waitFor();
    await page.getByText("Your week, Jordan").waitFor();
    await navigate("Profile");
    page.once("dialog", (d) => d.accept());
    await button("Clear planner data").click();
    await page.waitForURL("**/#Today");
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
  });
  assert.deepEqual(errors, []);
});

test("portable HTML works offline without a server", async (t) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium" });
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, viewport: { width: 390, height: 840 } });
  // Managed Chromium can prohibit file: navigation. Give it exactly this HTML
  // at a synthetic origin, with no server and all network traffic disabled.
  const url = "http://127.0.0.1:4174/Stepwell.html";
  const body = await readFile(new URL("../build/Stepwell.html", import.meta.url));
  await page.route(url, (route) => route.fulfill({ body, contentType: "text/html" }));
  page.setDefaultTimeout(5500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    if (req.url() !== url) errors.push(req.url());
  });
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(url);
  await page.getByText("Explore Jordan’s sample").click();
  await page.getByRole("button", { name: "Feedback" }).click();
  await page.getByLabel("What happened?").selectOption("Something didn’t work");
  const copy = page.getByRole("button", { name: "Copy summary" });
  await copy.waitFor();
  assert.equal(await page.locator(".feedbackPreview").count(), 0);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await copy.click();
  assert.equal(await page.locator(".feedbackPreview").innerText(), "Today · Something didn’t work");
  assert.equal(await page.getByRole("button", { name: "Send feedback" }).count(), 0);
  await page.keyboard.press("Escape");
  await page.getByText("Your week, Jordan").waitFor();
  await page.getByText("Create my own plan").click();
  await page.getByLabel(/Nickname/).fill("Kai");
  await page.getByRole("button", { name: "Create my plan" }).click();
  await page.getByText("Your week, Kai").waitFor();
  await page.reload();
  await page.getByText("Your week, Kai").waitFor();
  assert.deepEqual(errors, []);
});
