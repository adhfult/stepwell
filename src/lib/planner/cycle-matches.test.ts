import { describe, it, expect } from "vitest";
import { cycles, cycleStatus, cycleReview, datedRows, readCycles, reviewQueue, reviewBy } from "./cycles";
import { cycleMatcher, byFit } from "./cycle-matches";
import { samples, blank, states, grades, student } from "./model";
import { plus } from "./matches";
import csv from "../../../data/discovery/cycles.csv?raw";

const day = "2026-12-29";
const [jordan, riley] = samples;
const workshop = cycles.find((r) => r.id === "cycle-cocoa-chicago")!;
const scholarship = cycles.find((r) => r.title.startsWith("Peoria Cultivate"))!;
const trade = cycles.find((r) => r.title.startsWith("Quad City Regional"))!;

describe("Dated opportunity matching", () => {
  it("separates known location rules from travel and grade restrictions", () => {
    const senior = { ...jordan, profile: { ...jordan.profile, grade: 12 } };
    expect(cycleMatcher(jordan, day)(scholarship).suggested).toBe(false);
    expect(cycleMatcher(senior, day)(scholarship).suggested).toBe(true);
    expect(cycleMatcher(riley, day)(workshop).conflicts).toEqual([]);
    for (const st of ["IA", "IL", "OH"]) {
      const result = cycleMatcher({ ...senior, profile: { ...senior.profile, state: st } }, day)(trade);
      expect(result.suggested).toBe(st !== "OH");
    }
  });
  it("keeps conflicts out across grades 9–12 and every state including DC", () => {
    const pool = datedRows(day);
    let count = 0;
    for (const grade of grades)
      for (const state of states) {
        const student = { ...jordan, profile: { ...jordan.profile, grade, state } };
        const rows = pool.map(cycleMatcher(student, day)).filter((r) => r.suggested);
        expect(rows.length).toBeGreaterThan(0);
        expect(
          rows.every(
            ({ x }) =>
              (!x.localOnly || x.states.includes(state)) && (!x.grades.length || x.grades.includes(grade)),
          ),
        ).toBe(true);
        count++;
      }
    expect(count).toBe(204);
  });
  it("changes the ranking with interests, quiz answers and remote preferences", () => {
    const s = blank();
    const x = { ...workshop, subject: "Skilled trades" as const };
    expect(cycleMatcher(s, day)(x).suggested).toBe(false);
    s.answers = [5, 5, 5];
    expect(cycleMatcher(s, day)(x).reasons.join()).toContain("Related to");
    expect(cycleMatcher(riley, day)(x).reasons).toContain("Skilled trades interest");
    s.profile.limits = ["Remote study"];
    const remote = { ...x, format: "online" as const };
    expect([x, remote].map(cycleMatcher(s, day)).sort(byFit)[0].x).toBe(remote);
    expect(cycleMatcher(s, day)({ ...x, fee: "Unverified" }).free).toBe(false);
  });
  it("does not imply grade eligibility for missing rules", () => {
    const fit = cycleMatcher(jordan, day)({ ...workshop, grades: [] });
    expect(fit.notes).toContain("Confirm grade rules");
    expect(fit.reasons.join()).not.toContain("Grade");
  });
  it("removes disputed items from active dates until the source changes without altering public records", () => {
    const mark = {
      day,
      outcome: "Changed or unavailable",
      milestone: cycleReview(workshop, jordan, day).milestone,
      version: workshop.checked,
    };
    const s = student.parse({ ...jordan, sourceChecks: { [workshop.id]: mark } });
    expect(datedRows(day, s)).not.toContain(workshop);
    expect(datedRows(day, jordan)).toContain(workshop);
    expect(cycleReview({ ...workshop, event: "2027-01-20" }, s, day).disputed).toBe(false);
    s.sourceChecks![workshop.id].outcome = "Same details";
    expect(cycleReview(workshop, s, day).recentlyChecked).toBe(true);
    expect(cycleReview(workshop, s, plus(day, 8)).recentlyChecked).toBe(false);
    expect(cycleStatus(workshop, day)).toBe("Signup advertised");
    expect(datedRows(workshop.event, s)).not.toContain(workshop);
  });
});

describe("Freshness review", () => {
  it("prioritizes expiring evidence, newly opened windows and near cutoffs ahead of archived records", () => {
    // An unconfirmed cutoff needs review sooner than a newly checked opening.
    const report = { ...trade, status: "Reported" as const, opens: "", checked: day, sourceDate: day };
    const upcoming = { ...report, opens: "2027-01-02", deadline: "2027-02-25" };
    const closed = { ...workshop, status: "Closed" as const };
    const near = { ...report, deadline: "2027-01-03" };
    const confirmed = { ...near, source: "provider" as const, status: "Confirmed open" as const };
    expect(reviewQueue([confirmed], day)[0]).toMatchObject({ priority: 1, next: near.deadline });
    const queue = reviewQueue([closed, upcoming, near], day);
    expect(queue.map((r) => r.priority)).toEqual([0, 1, 3]);
    expect(reviewQueue([upcoming], upcoming.opens)[0].action).toBe("Verify opening");
    expect(reviewBy(upcoming)).toBe(upcoming.opens);
    expect(reviewQueue([upcoming], "2027-01-06")[0].priority).toBe(0);
  });
  it("rechecking an old invitation cannot extend a signup badge", () => {
    const stale = { ...workshop, sourceDate: plus(day, -31) };
    expect(cycleStatus(stale, day)).toBe("Check availability");
    expect(reviewQueue([stale], day)[0].priority).toBe(0);
  });
  it("rejects invalid tags and local requirements without a state", () => {
    const header = csv.split("\n")[0];
    const row: Record<string, string> = {
      id: "test",
      title: "Example",
      provider: "School",
      type: "Research",
      subject: "General",
      location: "US",
      eligibility: "Grades 9–12",
      url: "https://example.org",
      source: "cs",
      sourceDate: day,
      checked: day,
      deadline: "2027-01-12",
      fee: "Unverified",
      cost: "Unknown",
      status: "Reported",
    };
    const parse = (fields: Record<string, string>) =>
      readCycles(
        header +
          "\n" +
          header
            .split(",")
            .map((key) => fields[key] ?? "")
            .join(","),
      );
    expect(parse(row)).toHaveLength(1);
    for (const invalid of [
      { format: "other" },
      { states: "XX" },
      { grades: "13" },
      { localOnly: "yes" },
    ] as Record<string, string>[]) {
      expect(() => parse({ ...row, ...invalid })).toThrow();
    }
  });
});

describe("Provider windows and costs", () => {
  it("separates compensation from participation charges even when applying is free", () => {
    const s = blank();
    s.profile.limits = ["Lower costs"];
    const match = cycleMatcher(s, day);
    const intern = match(cycles.find((x) => x.id === "cycle-janelia-loudoun-county-summer-internship")!);
    expect(intern.reasons).toContain("Pay or stipend listed");
    expect(intern.notes).not.toContain("Costs listed");
    const camp = match(cycles.find((x) => x.title === "Rose-Hulman Operation Catapult")!);
    expect(camp.free).toBe(true);
    expect(camp.notes).toContain("Costs listed");
  });
  it("does not turn a verified cutoff or scheduled start into an open badge", () => {
    const camp = cycles.find((x) => x.title === "Hagan Scholarship")!;
    const confirmedDate = cycles.find((x) => x.title.includes("Euclid Contest"))!;
    expect(cycleStatus(camp, day)).toBe("Upcoming");
    expect(cycleStatus(camp, camp.opens)).toBe("Check availability");
    expect(cycleStatus(confirmedDate, day)).toBe("Check availability");
    expect(confirmedDate.source).toBe("provider");
  });
  it("requires an explicit fee statement and keeps application costs separate from participation", () => {
    const match = cycleMatcher(jordan, day);
    for (const fee of ["No fee advertised", "Directory lists free", "Unverified"]) {
      expect(match({ ...workshop, fee }).free).toBe(false);
    }
    expect(match(workshop).free).toBe(true);
    const mite = cycles.find((x) => x.title.startsWith("UT Austin My"))!;
    expect(match(mite).free).toBe(true);
    expect(mite.cost).toContain("$500");
    expect(mite.evidence.some((url) => url.endsWith("/mite/faqs/"))).toBe(true);
    const fair = cycles.find((x) => x.title.includes("Region II Science"))!;
    expect(fair.cost).toMatch(/Feb 25.*March 1/);
    expect(cycleStatus(fair, day)).toBe("Check availability");
  });
  it("limits new open badges to the evidence window", () => {
    for (const title of [
      "ExploraVision",
      "Guthrie Health",
      "Jarvis College",
      "Memorial Sloan Kettering Summer Student",
      "Eco Innovation",
    ]) {
      const x = cycles.find((row) => row.title.includes(title))!;
      expect(cycleStatus(x, day)).toBe("Confirmed open");
      expect(cycleStatus(x, "2027-01-06")).toBe("Check availability");
      expect(x.evidence.length).toBeGreaterThan(1);
    }
  });
  it("prefers the current Northeastern application to the older overview", () => {
    const ysp = cycles.find((x) => x.id === "cycle-research-hsr-037")!;
    expect(ysp.deadline).toBe("2027-02-17");
    expect(ysp.url).toMatch(/ysp\/apply\/$/);
    expect(cycleStatus(ysp, day)).toBe("Confirmed open");
    expect(datedRows("2027-02-18")).not.toContain(ysp);
  });
});
