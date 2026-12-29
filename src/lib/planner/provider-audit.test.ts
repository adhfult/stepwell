import { expect, it, vi } from "vitest";
import { monitorDay, providerAudit } from "./provider-audit";

const day = "2026-12-29";
const origin = "https://www.guthrie.org";
const x = { url: origin + "/scholarship", supportingUrls: [origin + "/news"], id: "grant", checked: "2026-12-20" };
const sleep = vi.fn(async () => {});

it("checks only headers, respects crawl delays and flags later revisions without updating evidence", async () => {
  const rows = [x, { ...x, id: "other", url: x.url + "#same", checked: "2026-12-25" }];
  const original = structuredClone(rows);
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response("User-agent: *\nCrawl-delay: 8"))
    .mockResolvedValueOnce(new Response(null, { headers: { "last-modified": "Fri, 25 Dec 2026 10:00:00 GMT" } }))
    .mockResolvedValueOnce(new Response(null, { status: 304 }));
  const report = await providerAudit(rows, day, { request, sleep });
  expect(request).toHaveBeenCalledTimes(3);
  expect(String(request.mock.calls[0][0])).toBe(origin + "/robots.txt");
  expect(request.mock.calls[1][1]).toMatchObject({
    method: "HEAD",
    redirect: "manual",
    headers: {
      "If-Modified-Since": new Date(x.checked).toUTCString(),
      "User-Agent": expect.stringContaining("StepwellBot"),
    },
  });
  expect(sleep).toHaveBeenCalledWith(8000);
  expect(report.results.map((p) => p.outcome)).toEqual(["Newer Last-Modified 2026-12-25", "HTTP 304"]);
  expect(report.markdown).toContain("grant, other");
  expect(rows).toEqual(original);
});

it("skips robots exclusions, redirects and unresponsive hosts", async () => {
  for (const response of [
    new Response("User-agent: *\nDisallow: /"),
    new Response("", { status: 429 }),
    new Response("", { status: 302 }),
    new Response("<html>blocked</html>"),
    new Response("a".repeat(512 * 1024 + 1)),
    new Response("User-agent: *\nCrawl-delay: 60"),
    null,
  ]) {
    const request = vi.fn<typeof fetch>(async () => {
      if (!response) throw Error("timeout");
      return response;
    });
    expect((await providerAudit([x], day, { request, sleep })).failed).toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
  }
});

it("refuses unreviewed hosts, credentials, queries, alternate ports and insecure URLs before any request", async () => {
  const request = vi.fn<typeof fetch>();
  const links = [
    "http://www.guthrie.org/",
    origin + ":9999/",
    origin + "/?key=test",
    "https://user:password@www.guthrie.org/",
    "https://127.0.0.1/",
    "https://unlisted.example",
  ];
  const report = await providerAudit([{ ...x, url: links[0], supportingUrls: links.slice(1) }], day, {
    request,
    sleep,
  });
  expect(request).not.toHaveBeenCalled();
  expect(report.markdown).not.toContain("password");
  expect(report.failed).toBe(true);
});

it("reports missing links and redirects without following them", async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response("", { status: 404 }))
    .mockResolvedValueOnce(new Response(null, { status: 301, headers: { location: "https://example.com" } }))
    .mockResolvedValueOnce(new Response(null, { status: 410 }));
  const report = await providerAudit([x], day, { request, sleep });
  expect(report.failed).toBe(true);
  expect(report.markdown).toContain("Review HTTP 301");
  expect(report.markdown).toContain("Review HTTP 410");
  expect(request).toHaveBeenCalledTimes(3);
});

it("stops a host after throttling and schedules each host once per week", async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(new Response(""))
    .mockResolvedValueOnce(new Response(null, { status: 429 }));
  for (let n = 0; n < 7; n++) {
    const date = "2026-12-" + (21 + n);
    const report = await providerAudit([x], date, { request, sleep, daily: true });
    expect(report.results.map((p) => p.outcome)).toEqual(
      new Date(date).getUTCDay() === monitorDay("www.guthrie.org") ? ["Review HTTP 429", "Host paused"] : [],
    );
  }
  expect(request).toHaveBeenCalledTimes(2);
});
