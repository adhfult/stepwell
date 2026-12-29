import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { openReports } from "./beta-store.mjs";
import { createBetaServer } from "./beta-server.mjs";
import { setup, directory, secret } from "./beta-fixture.mjs";
test("beta refuses plaintext internet hosts, short codes and missing volumes", () => {
  assert.throws(() => createBetaServer({ origin: "http://example.org", code: secret() }), /HTTPS/);
  assert.throws(() => createBetaServer({ origin: "https://example.org", code: "123" }), /BETA_CODE/);
  assert.throws(() => createBetaServer({ origin: "https://example.org", code: secret() }), /BETA_DATA_DIR/);
});
test("invite-only delivery, approved fields, session limits and revocation", async (t) => {
  const { base, code, dir, post } = await setup(t, true);
  const gate = await fetch(base);
  assert.equal(gate.headers.get("cache-control"), "no-store");
  assert.doesNotMatch(await gate.text(), /stepwell-beta|<script/);
  for (const path of ["/build/beta.html", "/Stepwell.html", "/feedback", "/feedback.sqlite", "/.env.beta"]) {
    assert.equal((await fetch(base + path)).status, 404);
  }
  const join = (val) =>
    post("/join", new URLSearchParams({ code: val }), { "Content-Type": "application/x-www-form-urlencoded" });
  assert.equal((await join("bad")).status, 401);
  const success = await join(code);
  assert.equal(success.status, 303);
  const ticket = success.headers.get("set-cookie");
  assert.match(ticket, /^__Host-stepwell=.+; Path=\/; HttpOnly; SameSite=Strict; Max-Age=7200; Secure$/);
  const cookie = ticket.split(";")[0];
  const page = await (await fetch(base, { headers: { cookie } })).text();
  assert.ok(page.includes("stepwell-beta") && !page.includes(code));
  const report = { area: "Opportunities", issue: "Wrong deadline", listing: "cycle-cocoa-chicago" };
  const send = (data, extra = {}) =>
    post("/feedback", JSON.stringify(data), { cookie, "Content-Type": "application/json", ...extra });
  assert.equal((await send(report, { cookie: "" })).status, 401);
  assert.equal((await send(report, { origin: "https://other.example" })).status, 403);
  for (const invalid of [
    { name: "test" },
    { listing: "unlisted" },
    { issue: "other" },
    { area: "__proto__" },
    { issue: "x".repeat(2048) },
  ]) {
    assert.equal((await send({ ...report, ...invalid })).status, 400);
  }
  for (let i = 0; i < 30; i++) assert.equal((await send(report)).status, 204);
  assert.equal((await send(report)).status, 429);
  const reports = openReports(dir);
  const rows = reports.read();
  assert.equal(rows.length, 1);
  assert.deepEqual({ ...rows[0] }, { ...report, day: new Date().toISOString().slice(0, 10), total: 30 });
  reports.close();
  assert.equal((await post("/leave", "", { cookie })).status, 204);
  assert.equal((await send(report)).status, 401);
  assert.doesNotMatch(await (await fetch(base, { headers: { cookie } })).text(), /stepwell-beta/);
});
test("old counts expire and operator can erase remaining counts", (t) => {
  const dir = directory(t);
  const store = openReports(dir);
  store.add({ area: "Welcome", issue: "Hard to read or use", listing: "" });
  const db = new DatabaseSync(join(dir, "feedback.sqlite"));
  db.exec("INSERT INTO counts VALUES(date('now','-30 days'),'Today','Broken link','',1)");
  db.close();
  store.prune();
  assert.equal(store.read().length, 1);
  store.clear();
  assert.deepEqual(store.read(), []);
  store.close();
});
