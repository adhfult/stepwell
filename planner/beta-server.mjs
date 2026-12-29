import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { areas, issues } from "./feedback-options.mjs";
import { openReports } from "./beta-store.mjs";

const lifetime = 7200;
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024) throw Error("Too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString();
}

export function createBetaServer({ origin, code, dir }) {
  const url = new URL(origin);
  const local = url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname);
  if (url.origin !== origin || (!local && url.protocol !== "https:"))
    throw Error("BETA_ORIGIN must be an HTTPS origin or loopback address");
  if (typeof code !== "string" || !/^[a-zA-Z0-9_-]{24,128}$/.test(code))
    throw Error("Use a random 24–128 character BETA_CODE");
  const gate = read("./invite.html");
  const planner = read("../build/beta.html");
  const ids = new Set(JSON.parse(read("../build/beta-ids.json")));
  const reports = openReports(dir);
  const sessions = new Map();
  const cookie = local ? "stepwell" : "__Host-stepwell";
  const ticket = (token, age) =>
    cookie + "=" + token + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + age + (local ? "" : "; Secure");
  let attempts = 0;
  let windowEnd = 0;
  function prune() {
    for (const [token, s] of sessions) if (s.until <= Date.now()) sessions.delete(token);
    reports.prune();
  }
  const timer = setInterval(prune, 3600000).unref();
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Referrer-Policy", "same-origin");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    );
    const html = (status, page) => res.writeHead(status, { "Content-Type": "text/html; charset=utf-8" }).end(page);
    const end = (status) => res.writeHead(status).end();
    if (req.method === "GET" && req.url === "/healthz") return end(204);
    if (req.headers.host !== url.host) return end(403);
    const token = req.headers.cookie
      ?.split(/;\s*/)
      .find((x) => x.startsWith(cookie + "="))
      ?.slice(cookie.length + 1);
    const session = sessions.get(token);
    const active = session && session.until > Date.now();
    if (req.method === "GET" && req.url === "/") {
      if (!active) return html(200, gate);
      // The built page has hash-based CSP for its embedded script and stylesheet.
      res.setHeader("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
      return html(
        200,
        planner.replace(
          'name="stepwell-beta" content="active"',
          'name="stepwell-beta" content="' + Math.ceil((session.until - Date.now()) / 1000) + '"',
        ),
      );
    }
    if (req.method !== "POST") return end(404);
    if (req.headers.origin !== origin) return end(403);
    if (req.url === "/join") {
      // A single small cohort shares a limit. No IP address is needed.
      if (Date.now() >= windowEnd) {
        attempts = 0;
        windowEnd = Date.now() + 60000;
      }
      if (++attempts > 60)
        return html(
          429,
          gate.replace("<!--message-->", '<p role="alert">Please wait a minute and try again.</p>'),
        );
      if (req.headers["content-type"] !== "application/x-www-form-urlencoded") return end(415);
      let value;
      try {
        value = Buffer.from(new URLSearchParams(await body(req)).get("code") ?? "");
      } catch {
        return end(400);
      }
      if (value.length !== code.length || !timingSafeEqual(value, Buffer.from(code)))
        return html(
          401,
          gate.replace("<!--message-->", '<p role="alert">Check your invite code and try again.</p>'),
        );
      sessions.delete(token);
      const id = randomBytes(32).toString("hex");
      sessions.set(id, { until: Date.now() + lifetime * 1000, sent: 0 });
      res.setHeader("Set-Cookie", ticket(id, lifetime));
      res.writeHead(303, { Location: "/" }).end();
      return;
    }
    if (req.url === "/leave") {
      sessions.delete(token);
      res.setHeader("Set-Cookie", ticket("", 0));
      return end(204);
    }
    if (req.url !== "/feedback") return end(404);
    if (!active) return end(401);
    if (req.headers["content-type"] !== "application/json") return end(415);
    let report;
    try {
      report = JSON.parse(await body(req));
    } catch {
      return end(400);
    }
    if (
      !report ||
      Object.keys(report).length !== 3 ||
      typeof report.area !== "string" ||
      !Object.hasOwn(areas, report.area) ||
      !issues.includes(report.issue) ||
      !(report.listing === "" || ids.has(report.listing))
    )
      return end(400);
    if (sessions.get(token) !== session || Date.now() >= session.until) return end(401);
    if (session.sent >= 30) return end(429);
    try {
      reports.add(report);
      session.sent++;
      return end(204);
    } catch {
      return end(503);
    }
  });
  server.on("close", () => {
    clearInterval(timer);
    reports.close();
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.umask(0o077);
  const origin = process.env.BETA_ORIGIN;
  const server = createBetaServer({ origin, code: process.env.BETA_CODE, dir: process.env.BETA_DATA_DIR });
  server.listen(Number(process.env.PORT ?? 3000), origin.startsWith("https:") ? "0.0.0.0" : "127.0.0.1");
}
