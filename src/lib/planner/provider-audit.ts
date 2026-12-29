// Read-only link monitor. Only robots.txt is downloaded. Content review stays manual.
import robotsParser from "robots-parser";
import approved from "../../../data/discovery/monitor-hosts.txt?raw";
import type { Cycle } from "./cycles";

const hosts = new Set(approved.trim().split(/\s+/));
type Page = { url: URL; ids: Set<string>; checked: string; outcome: string };
type Listing = Pick<Cycle, "url" | "supportingUrls" | "id" | "checked">;

// Reject oversized policies instead of interpreting a potentially incomplete rule set.
async function readPolicy(response: Response) {
  if (response.status === 404 || !response.body) {
    await response.body?.cancel();
    return "";
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > 512 * 1024) {
      await reader.cancel();
      throw Error("Oversized robots.txt");
    }
    text += decoder.decode(value, { stream: true });
  }
}

export function monitorDay(host: string) {
  return Array.from(host).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 7, 0);
}

export async function providerAudit(
  listings: Listing[],
  day: string,
  {
    daily = false,
    contact = "",
    request = fetch,
    sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  } = {},
) {
  const pages = new Map<string, Page>();
  for (const x of listings) {
    for (const link of [x.url, ...x.supportingUrls]) {
      const url = new URL(link);
      if (daily && monitorDay(url.hostname) !== new Date(day).getUTCDay()) continue;
      url.hash = "";
      const page = pages.get(url.href) ?? { url, ids: new Set<string>(), checked: x.checked, outcome: "" };
      page.ids.add(x.id);
      if (x.checked < page.checked) page.checked = x.checked;
      pages.set(url.href, page);
    }
  }
  const groups = new Map<string, Page[]>();
  for (const page of pages.values()) {
    const { url } = page;
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      !hosts.has(url.hostname)
    ) {
      page.outcome = "Outside monitor list";
      continue;
    }
    const group = groups.get(url.hostname) ?? [];
    group.push(page);
    groups.set(url.hostname, group);
  }
  if (groups.size + pages.size > 600) throw Error("Provider monitor request limit exceeded");
  const headers = {
    "User-Agent": "StepwellBot/1.0 (+" + (contact || "https://github.com/adhfult/stepwell") + ")",
  };
  const options = () => ({ redirect: "manual" as const, signal: AbortSignal.timeout(12000) });
  async function checkHost(group: Page[]) {
    const robotsUrl = new URL("/robots.txt", group[0].url);
    const response = await request(robotsUrl, { ...options(), headers });
    if (response.status !== 404 && response.status !== 200) {
      await response.body?.cancel();
      return "robots.txt HTTP " + response.status;
    }
    const text = await readPolicy(response);
    if (response.ok && /<html\b|<!doctype html/i.test(text)) return "Unexpected robots.txt";
    const rules = robotsParser(robotsUrl.href, text);
    const delay = Math.max(5, rules.getCrawlDelay("StepwellBot") ?? 0);
    if (delay > 30) return "Long crawl delay";
    for (const page of group) {
      if (rules.isDisallowed(page.url.href, "StepwellBot")) {
        page.outcome = "Disallowed by robots.txt";
        continue;
      }
      await sleep(delay * 1000);
      const result = await request(page.url, {
        ...options(),
        method: "HEAD",
        headers: { ...headers, "If-Modified-Since": new Date(page.checked).toUTCString() },
      });
      const modified = Date.parse(result.headers.get("last-modified") ?? "");
      if (result.status === 304) page.outcome = "HTTP 304";
      else if (result.status === 200) {
        page.outcome =
          modified >= Date.parse(page.checked) + 86400000
            ? "Newer Last-Modified " + new Date(modified).toISOString().slice(0, 10)
            : "HTTP 200";
      } else {
        page.outcome = "Review HTTP " + result.status;
        if ([401, 403, 429].includes(result.status) || result.status >= 500) return "Host paused";
      }
    }
  }
  const pending = [...groups.values()].sort((a, b) => b.length - a.length);
  async function worker() {
    for (let group; (group = pending.shift()); ) {
      const reason = await checkHost(group).catch(() => "Network or policy check failed");
      for (const p of group) if (!p.outcome) p.outcome = reason ?? "Skipped";
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  const results = [...pages.values()];
  const review = results.filter((p) => !["HTTP 200", "HTTP 304"].includes(p.outcome));
  const broken = results.filter((p) => /^Review HTTP (404|410)$/.test(p.outcome));
  const answered = results.filter((p) => p.outcome.startsWith("HTTP ") || p.outcome.startsWith("Newer"));
  const markdown = [
    "## Provider link checks for " + day,
    "",
    results.length +
      " distinct links in this " +
      (daily ? "daily batch" : "full run") +
      ". " +
      answered.length +
      " returned 200 or 304. " +
      review.length +
      " need manual attention, including " +
      broken.length +
      " missing links.",
    "A newer header can reflect an unrelated edit. A reachable page cannot establish fees, deadlines or availability. These checks never renew a review date.",
    "",
    "Result | Listing IDs | Provider",
    "---|---|---",
    ...review.map((p) =>
      [
        p.outcome,
        [...p.ids].join(", "),
        p.outcome === "Outside monitor list" ? "See catalog" : "[Check source](<" + p.url.href + ">)",
      ].join(" | "),
    ),
    "",
  ].join("\n");
  return { results, markdown, failed: broken.length > 0 || (results.length > 0 && !answered.length) };
}
