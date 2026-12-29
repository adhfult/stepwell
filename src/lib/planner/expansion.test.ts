import { describe, expect, it } from "vitest";
import { schoolDirectory, findSchools } from "./colleges";
import { allRecords, laterRecords } from "./catalog";
import { commitments } from "./commitments";
import { matches } from "./matches";
import { samples } from "./model";
import { candidates } from "./week";
const { colleges } = schoolDirectory();

const day = "2026-12-29";
describe("college lookup", () => {
  it("only lists distinct HTTPS .edu addresses without account or tracking data", () => {
    expect(colleges).toHaveLength(3814);
    expect(new Set(colleges.map((x) => x.name + "|" + x.url)).size).toBe(colleges.length);
    for (const x of colleges) {
      const u = new URL(x.url);
      expect(u.protocol).toBe("https:");
      expect(u.hostname).toMatch(/\.edu$/);
      expect(u.username + u.password + u.search + u.hash).toBe("");
    }
  });
  it("searches names and domains and restricts scholarship links to exact matches", () => {
    expect(findSchools("ILLINOIS.EDU", false).some((x) => x.name.includes("Urbana-Champaign"))).toBe(true);
    expect(findSchools("cal poly pomona", true)[0]?.aid?.id).toBe("ca-cal-poly-pomona");
    const rows = findSchools("", true);
    expect(rows).toHaveLength(100);
    expect(rows.every((x) => x.name === x.aid?.name)).toBe(true);
  });
});
describe("separate planning horizons", () => {
  it("preserves each source and prevents later-stage references from generating actions", () => {
    const ids = new Set(laterRecords.map((x) => x.id));
    expect(ids.size).toBe(92);
    const s = { ...samples[0], saved: [...ids] };
    const rows = matches(s, day, true);
    expect(rows).toHaveLength(394);
    expect(new Set(rows.map((x) => x.id)).size).toBe(allRecords.length);
    for (const x of laterRecords) {
      const row = rows.find((y) => y.id === x.id);
      expect(row).toMatchObject({
        active: false,
        laterStage: true,
        official: x.url,
        checked: x.checked_at,
        title: x.title,
      });
      expect(row?.stages).not.toContain("High school");
    }
    expect(candidates(s, day).some((x) => ids.has(x.id))).toBe(false);
  });
  it("surfaces loan conversions and military service in saved and weekly records", () => {
    const student = { ...samples[2], profile: { ...samples[2].profile, state: "NY" } };
    const rows = matches(student, day, true);
    for (const id of Object.keys(commitments)) expect(rows.find((x) => x.id === id)?.commitment, id).toBeTruthy();
    expect(rows.find((x) => x.id === "ny-stem-incentive-program")?.commitment).toContain("loan with interest");
    const tasks = candidates(student, day);
    expect(tasks.find((t) => t.id === "ny-excelsior-scholarship")?.why).toContain("loan");
    expect(tasks.find((t) => t.id === "us-army-rotc-scholarship")?.why).toContain("service");
  });
  it("keeps recurring dates out of confirmed windows", () => {
    const rows = matches(samples[0], day);
    expect(rows.filter((x) => x.typical).every((x) => !x.date)).toBe(true);
    expect(rows.filter((x) => x.typical && x.deadline.includes("01-"))).toHaveLength(7);
  });
});
