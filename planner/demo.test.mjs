// Run against the loopback-only Next development demo. Never creates a user.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

test("fictional saved plan shows three fee states and keeps completion within three slots", async (t) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium" });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1280, height: 920 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) => {
    if (new URL(route.request().url()).hostname !== "127.0.0.1") return route.abort();
    return route.continue();
  });
  await page.goto("http://127.0.0.1:3210/demo", { timeout: 90000 });
  await page.getByRole("heading", { name: "Jordan’s saved plan" }).waitFor();
  const actions = page.getByRole("region", { name: "This week" });
  const fees = page.getByRole("region", { name: "Saved scholarships" });
  const rows = fees.getByRole("listitem");
  assert.equal(await rows.count(), 3);
  assert.match(await rows.nth(0).innerText(), /fee unknown/i);
  assert.doesNotMatch(await rows.nth(0).innerText(), /free|no application fee/i);
  assert.match(await rows.nth(1).innerText(), /No application fee/);
  assert.match(await rows.nth(2).innerText(), /\$12\.50/);
  const items = actions.getByRole("listitem");
  assert.equal(await items.count(), 3);
  await page.evaluate(() => document.fonts.ready);
  await mkdir("build/demo", { recursive: true });
  await page.screenshot({ path: "build/demo/plan.png", fullPage: true });
  for (let i = 1; i <= 3; i++) {
    await actions
      .getByRole("button", { name: /Mark done/ })
      .first()
      .click();
    await actions.getByText(i + " of 3 done").waitFor();
    assert.equal(await items.count(), 3);
  }
  await page.screenshot({ path: "build/demo/complete.png", fullPage: true });
  await actions.getByRole("button", { name: /Undo/ }).first().click();
  await actions.getByText("2 of 3 done").waitFor();
  await page.setViewportSize({ width: 360, height: 800 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0);
  await page.screenshot({ path: "build/demo/phone.png", fullPage: true });
  await page.reload();
  await actions.getByText("0 of 3 done").waitFor();
  assert.deepEqual(errors, []);
});
