import { describe, expect, it } from "vitest";
import { allRecords, earlyGuidance, laterRecords, records } from "./catalog";
import { matches } from "./matches";
import { blank, type Profile } from "./model";

const today = "2026-12-29";

function lead(id: string, grade: number, school: Profile["school"] = "Skip", day = today) {
  const s = blank(new Date(today));
  s.profile = { ...s.profile, state: id.slice(0, 2).toUpperCase(), school, grade, year: 2039 - grade };
  const row = matches(s, day).find((x) => x.id === id);
  if (!row) throw new Error("Missing opportunity " + id);
  return row;
}

describe("early scholarship planning", () => {
  it("keeps later-stage records out of the high school matcher", () => {
    const ids = new Set(matches(blank(), today).map((x) => x.id));
    expect(records.length + laterRecords.length).toBe(allRecords.length);
    expect(laterRecords.length).toBeGreaterThan(0);
    expect(laterRecords.every((x) => !ids.has(x.id) && !x.stages.includes("high_school"))).toBe(true);
  });

  it("surfaces early preparation steps without requiring a senior-year application", () => {
    for (const [id, evidence] of [
      ["mo-a-plus-scholarship", "50 hours"],
      ["ky-kees", "2.75"],
      ["wy-hathaway-scholarship", "Success Curriculum"],
    ]) {
      const x = lead(id, 9);
      expect(x.active, id).toBe(true);
      expect(x.missing.join(" ")).toContain(evidence);
      expect(x.date).toBeUndefined();
    }
    expect(lead("ky-kees", 9, "Home school").missing.join(" ")).toContain("ACT or SAT scores only");
    expect(lead("wy-hathaway-need-based", 9).status).toBe("Future option");
  });

  it("distinguishes the junior testing window from senior notification", () => {
    const id = "nd-scholars-program";
    expect(lead(id, 10).status).toBe("Future option");
    expect(lead(id, 11).active).toBe(true);
    expect(lead(id, 11).deadline).toMatch(/No application.*July 1 through June 30 of junior year/);
    expect(lead(id, 12).missing.join(" ")).toContain("senior-year email");
  });

  it("shows each recurring term without inventing a year or overriding an archived record", () => {
    const id = "ne-access-college-early-scholarship";
    const row = lead(id, 9);
    expect(row.active).toBe(true);
    expect(row.date).toBeUndefined();
    expect(row.deadline).toMatch(/Dec 15.*Feb 15.*May 15.*Jul 15/);
    expect(lead("id-armed-forces-pso-dependent", 12).deadline).toMatch(/Jul 1.*Dec 1.*Apr 15/);
    expect(lead(id, 9, "Skip", "2028-01-01").deadline).not.toContain("Dec 15");
  });

  it("explains middle school signup rules and their exceptions without collecting private details", () => {
    const indiana = lead("in-21st-century-scholars", 11);
    expect(indiana.deadline).toContain("grade 8");
    expect(indiana.missing.join(" ")).toContain("foster youth");
    const washington = "wa-college-bound-scholarship";
    expect(lead(washington, 9).missing.join(" ")).toContain("newly eligible");
    expect(lead(washington, 10).missing.join(" ")).toContain("earlier enrollment");
  });

  it("flags public school conflicts while leaving skipped and other school types open", () => {
    for (const id of ["in-mitch-daniels-early-graduation", "sd-jump-start-scholarship"]) {
      for (const school of ["Private", "Home school"] as const)
        expect(lead(id, 11, school).status).toBe("Outside criteria");
      for (const school of ["Skip", "Other", "Public"] as const) expect(lead(id, 11, school).active).toBe(true);
    }
    expect(lead("in-mitch-daniels-early-graduation", 11).date).toBe("2027-08-31");
    for (const x of records.filter((x) => x.deadline.date)) {
      expect(earlyGuidance(x.id, blank().profile).deadline, x.id).toBeUndefined();
    }
  });

  it("distinguishes dual enrollment routes and conditional cost coverage", () => {
    const tn = "tn-dual-enrollment-grant";
    for (const grade of [9, 10])
      expect(lead(tn, grade).missing.join(" ")).toContain("College of Applied Technology");
    expect(lead(tn, 11).missing.join(" ")).toContain("dual enrollment courses");
    expect(lead("ga-dual-enrollment", 10).missing.join(" ")).toContain("SAT 1200 or ACT 26");
    expect(lead("ga-dual-enrollment", 11).missing.join(" ")).not.toContain("SAT 1200");
    expect(lead("ut-summer-mathematics-program", 11).missing.join(" ")).toContain("permanent residents");
  });
});
