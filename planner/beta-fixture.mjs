import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { createServer } from "node:net";

import { createBetaServer } from "./beta-server.mjs";

export const secret = () => randomBytes(24).toString("hex");
export function directory(t) {
  const dir = mkdtempSync(join(tmpdir(), "stepwell-beta-"));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  return dir;
}
export async function setup(t, https = false) {
  const dir = directory(t);
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const base = "http://127.0.0.1:" + port;
  const origin = https ? base.replace("http:", "https:") : base;
  const code = secret();
  const server = createBetaServer({ origin, dir, code }).listen(port, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const post = (path, body, headers = {}) =>
    fetch(base + path, { method: "POST", redirect: "manual", headers: { origin, ...headers }, body });
  return { dir, base, code, post };
}
