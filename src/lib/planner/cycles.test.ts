import { cycleMatcher } from "./cycle-matches";
import { describe, it, expect } from "vitest";
import { cycles, readCycles, cycleStatus, inCycle, datedRows, nextDate, reviewBy, reviewQueue } from "./cycles";
import { candidates } from "./week";
import { samples } from "./model";
import { allRecords } from "./catalog";
import csv from "../../../data/discovery/cycles.csv?raw";
const today = "2026-12-29";
// Keep validation and rollover examples independent of catalog order and refreshes.
const header = csv.split("\n")[0];
const fields: Record<string, string> = {
  id: "sample",
  title: "Example",
  provider: "College",
  type: "Program",
  subject: "Engineering",
  location: "US",
  eligibility: "Grades 9–12",
  url: "https://example.org/",
  source: "cs",
  sourceDate: "2026-12-01",
  checked: today,
  deadline: "2027-03-11",
  fee: "Unverified",
  cost: "Unverified",
  status: "Reported",
};
const fixture = (overrides: Record<string, string> = {}) =>
  header
    .split(",")
    .map((k) => overrides[k] ?? fields[k] ?? "")
    .join(",");
const first = fixture();
const row = readCycles(header + "\n" + first)[0];
describe("current-cycle dates and evidence", () => {
  it("requires dated evidence and distinct links from the historical catalog", () => {
    const urls = new Set(allRecords.map((r) => r.url));
    expect(cycles.length).toBeGreaterThanOrEqual(109);
    for (const x of cycles) {
      expect(urls.has(x.url)).toBe(false);

      expect(x.evidence.every((url) => url.startsWith("https://"))).toBe(true);
      expect(x.id.length).toBeLessThanOrEqual(160);
    }
  });
  it("allows reusing a provider page for a new season while rejecting overlapping windows", () => {
    const newId = "second-season" + first.slice(first.indexOf(","));
    const read = (second: string) => readCycles([header, first, second].join("\n"));
    expect(() => read(newId)).toThrow("Overlapping");
    const later = fixture({ id: "second-season", checked: "2027-12-29", deadline: "2028-03-11" });
    expect(read(later)).toHaveLength(2);
  });
  it("keeps announced future starts and expired deadlines out of current dates", () => {
    const x = { ...row, opens: "2027-01-04", deadline: "2027-01-31" };
    expect(cycleStatus(x, "2027-01-03")).toBe("Upcoming");
    expect(inCycle(x, x.opens)).toBe(true);
    expect(inCycle(x, x.deadline)).toBe(true);
    expect(inCycle(x, "2027-02-01")).toBe(false);
    expect(inCycle({ ...x, status: "Closed" }, x.opens)).toBe(false);
  });
  it("does not invent a deadline for an event", () => {
    const x = cycles.find((r) => r.id === "cycle-cocoa-chicago")!;
    expect(x.event).toBe("2027-01-17");
    expect(x.deadline).toBe("");
    expect(cycleStatus(x, today)).toBe("Signup advertised");
    expect(inCycle(x, x.event)).toBe(false);
  });
  it("expires evidence and never implies registration from a future date", () => {
    expect(cycleStatus(row, today)).toBe("Check availability");
    expect(inCycle({ ...row, deadline: "2027-12-31" }, "2027-05-01")).toBe(false);
    const open = { ...row, status: "Confirmed open" as const, source: "provider" as const, sourceDate: today };
    expect(cycleStatus(open, "2027-01-05")).toBe("Confirmed open");
    expect(cycleStatus(open, "2027-01-06")).toBe("Check availability");
    expect(inCycle(open, "2026-12-20")).toBe(false);
  });
  it("rejects duplicated rows, unsafe links, unsupported status claims and impossible dates", () => {
    const load = (r: string) => readCycles(header + "\n" + r);
    expect(() => load(first + "\n" + first)).toThrow();
    expect(() => load(first.replace("https://", "http://"))).toThrow();
    expect(() => load(first.replace("Reported", "Confirmed open"))).toThrow();
    expect(() => load(first.replace(/2027-\d\d-\d\d/, "2027-02-30"))).toThrow();
  });
  it("separates reported cycles from weekly recommendations even if saved", () => {
    const ids = cycles.map((x) => x.id);
    expect(candidates({ ...samples[0], saved: ids }, today).some((t) => ids.includes(t.id))).toBe(false);
    expect(datedRows(today).every((x) => inCycle(x, today))).toBe(true);
  });
});

describe("Multistage dates and evidence", () => {
  const early = {
    ...row,
    earlyDate: "2027-01-10",
    earlyKind: "Early application",
    deadline: "2027-03-14",
    deadlineKind: "Final application",
  };
  it("starts the review 14 days ahead and rolls forward only after the early cutoff", () => {
    expect(reviewBy(early)).toBe("2026-12-27");
    expect(reviewQueue([early], today)[0].priority).toBe(0);
    expect(nextDate(early, "2027-01-10")).toEqual({ day: "2027-01-10", kind: "Early application" });
    expect(nextDate(early, "2027-01-11")).toEqual({ day: "2027-03-14", kind: "Final application" });
    expect(reviewQueue([early], "2027-01-11")[0].priority).toBe(2);
  });
  it("advances from early admission to aid and then final admission", () => {
    const x = { ...early, aidDate: "2027-02-02" };
    expect(nextDate(x, today).day).toBe(early.earlyDate);
    expect(nextDate(x, "2027-01-11")).toEqual({ day: "2027-02-02", kind: "Financial aid" });
    expect(nextDate(x, "2027-02-03").day).toBe(early.deadline);
    expect(() => readCycles(header + "\n" + fixture({ aidDate: "2027-04-01" }))).toThrow();
  });
  it("rejects missing labels, missing cutoffs and reversed dates", () => {
    const prefix = first.split(",").slice(0, -3).join(",");
    for (const extra of ["2027-01-01,,Final", ",Early,Final", "2027-03-12,Early,Final"]) {
      expect(() => readCycles(header + "\n" + prefix + "," + extra)).toThrow();
    }
    expect(() => readCycles(header + "\n" + first.replace("2027-03-11", ""))).toThrow();
  });
  it("exposes uncertain leads for inspection only, even with matching preferences", () => {
    const x = {
      ...early,
      subject: "Engineering" as const,
      grades: [],
      states: [],
      localOnly: false,
      format: "online" as const,
    };
    const fit = cycleMatcher(
      { ...samples[0], profile: { ...samples[0].profile, interests: ["Engineering"], limits: ["Remote study"] } },
      today,
    );
    expect(fit(x).suggested).toBe(true);
    const unsure = { ...x, status: "Uncorroborated" as const };
    expect(inCycle(unsure, today)).toBe(true);
    expect(fit(unsure).suggested).toBe(false);
    expect(fit({ ...x, deadline: "2026-12-28", earlyDate: "", earlyKind: "" }).suggested).toBe(false);
    expect(fit({ ...x, opens: "2027-01-01" }).suggested).toBe(false);
  });
  it("does not promise availability throughout the final calendar day", () => {
    const x = {
      ...row,
      source: "provider" as const,
      status: "Confirmed open" as const,
      sourceDate: today,
      deadline: "2026-12-30",
    };
    expect(cycleStatus(x, today)).toBe("Confirmed open");
    expect(cycleStatus(x, x.deadline)).toBe("Check availability");
    expect(cycleStatus(x, "2026-12-31")).toBe("Deadline passed");
  });
});

describe("Direct provider checks", () => {
  it("drops unverified late rounds and expires provider evidence on the cutoff", () => {
    const x = cycles.find((x) => x.id === "cycle-seed-scholars-program")!;
    expect(x.source).toBe("provider");
    expect(nextDate(x, today)).toEqual({ day: "2026-12-31", kind: "Regular application" });
    expect(cycleStatus(x, today)).toBe("Confirmed open");
    expect(cycleStatus(x, x.deadline)).toBe("Check availability");
    expect(inCycle(x, "2027-01-01")).toBe(false);
    expect(cycleMatcher(samples[0], today)(x).free).toBe(false);
  });
  it("retains unavailable bookmarks without publishing or inventing deadlines", () => {
    const x = cycles.find((x) => x.id === "cycle-the-diana-award")!;
    expect(x.deadline).toBe("");
    expect(cycleStatus(x, today)).toBe("Unavailable");
    expect(datedRows(today)).not.toContain(x);
    expect(cycleMatcher(samples[0], today)(x).suggested).toBe(false);
    expect(reviewQueue([x], today)[0]).toMatchObject({ priority: 2, next: "2027-01-28", milestone: { day: "" } });
    expect(reviewQueue([x], "2027-01-28")[0].priority).toBe(0);
  });
  it("checks linked evidence and keeps unverified fees out of free entry", () => {
    const x = cycles.find((x) => x.id === "cycle-rockefeller-jumpstart")!;
    expect(x.evidence).toHaveLength(2);
    expect(x.evidence[1]).toContain("labjumpstartfaqs");
    const match = cycleMatcher(samples[0], today);
    expect(match(x).free).toBe(true);
    expect(match({ ...x, fee: "Unverified" }).free).toBe(false);
    expect(() => readCycles(csv.replace(x.evidence[1], "http://example.org/"))).toThrow();
  });
  it("updates local and grade exclusions from provider eligibility", () => {
    const x = cycles.find((x) => x.id === "cycle-roswell-park-summer-research-experience-in-cancer")!;
    const match = (grade: number, state: string) =>
      cycleMatcher({ ...samples[0], profile: { ...samples[0].profile, grade, state } }, today)(x);
    expect(match(11, "NY").conflicts).toEqual([]);
    expect(match(10, "NY").conflicts).toContain("Listed grades 11");
    expect(match(11, "NJ").conflicts).toContain("Local rules in NY");
  });
});
