import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import axe from "axe-core";
import { setup } from "./beta-fixture.mjs";
import { openReports } from "./beta-store.mjs";

test("private beta on a phone, from invitation to sign-out", async (t) => {
  const { base, code, dir } = await setup(t);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium" });
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 320, height: 800 } });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  const posts = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!r.url().startsWith(base + "/")) errors.push(r.url());
    if (r.method() === "POST" && !r.url().endsWith("/join")) posts.push([r.url(), r.postData()]);
  });
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const accessible = async () => {
    await page.evaluate(axe.source);
    const result = await page.evaluate(async () => {
      const { violations } = await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      });
      return violations.map((v) => [v.id, v.nodes[0].target]);
    });
    assert.deepEqual(result, []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0);
  };
  await page.goto(base);
  await accessible();
  await page.getByLabel("Invite code").fill(code);
  await btn("Join the beta").click();
  await page.getByText("Plan your next step", { exact: true }).waitFor();
  await page.getByText("Create my own plan").click();
  await page.getByText("Cancel setup").click();
  await page.getByText("Create my own plan").click();
  assert.equal(await page.getByLabel(/Nickname/).inputValue(), "");
  assert.equal(await page.getByLabel(/Remember this plan/).count(), 0);
  await page.getByLabel(/Nickname/).fill("Raven");
  await btn("Create my plan").click();
  await page.getByText("Your week, Raven").waitFor();
  assert.equal(await page.evaluate(() => sessionStorage.length + localStorage.length), 0);
  await page.getByRole("link", { name: "Programs", exact: true }).click();
  const card = page.locator("article").first();
  await card.locator("summary").click();
  const listing = await card.getAttribute("id");
  await card.getByText("Report this listing").click();
  await page.getByLabel("What happened?").selectOption("Broken link");
  const report = page.getByRole("dialog", { name: "Report a listing" });
  const title = await card.locator("h2").innerText();
  const text = await report.innerText();
  assert.ok(listing && !text.includes(listing));
  assert.equal(text.split(title).length, 2, "Show the listing title once");
  await accessible();
  assert.deepEqual(posts, []);
  await btn("Send feedback").click();
  await page.getByText(/feedback was received/).waitFor();
  await btn("Done").click();
  assert.deepEqual(posts, [
    [base + "/feedback", JSON.stringify({ area: "Programs", issue: "Broken link", listing })],
  ]);
  const store = openReports(dir);
  assert.equal(store.read()[0].listing, listing);
  store.close();
  await page.reload();
  await page.getByText("Fictional sample", { exact: true }).waitFor();
  assert.doesNotMatch(await page.locator("body").innerText(), /Raven/);
  const other = await page.context().newPage();
  await other.goto(base);
  await other.getByText("Explore Jordan’s sample").click({ timeout: 6000 });
  page.once("dialog", (dialog) => dialog.accept());
  await btn("End session").click();
  await page.getByLabel("Invite code").waitFor();
  await other.getByText("Beta closed in another tab").waitFor({ timeout: 6000 });
  assert.equal((await page.context().cookies()).length, 0);
  assert.deepEqual(errors, []);
});
