import { describe, it, expect } from "vitest";
import { cycles, readCycles, cycleStatus, inCycle, datedRows } from "./cycles";
import { candidates } from "./week";
import { samples } from "./model";
import { allRecords } from "./catalog";
import csv from "../../../data/discovery/cycles.csv?raw";
const today = "2026-12-29";
const row = cycles.find((x) => x.id === "cycle-carnegie-mellon-ai-scholars")!;
describe("current-cycle dates and evidence", () => {
  it("requires dated evidence and a distinct URL and ID for each new listing", () => {
    const urls = new Set(allRecords.map((r) => r.url));
    expect(cycles.length).toBeGreaterThanOrEqual(109);
    for (const x of cycles) {
      expect(urls.has(x.url)).toBe(false);
      urls.add(x.url);
      expect(x.evidence.every((url) => url.startsWith("https://"))).toBe(true);
      expect(x.id.length).toBeLessThanOrEqual(160);
    }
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
    const [header, first] = csv.split("\n");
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
