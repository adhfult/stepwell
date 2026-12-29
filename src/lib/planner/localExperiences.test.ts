import { describe, expect, it } from "vitest";
import { beforeCutoff, experienceGroups, locationMatches } from "./localExperiences";
import { matches } from "./matches";
import { samples, states } from "./model";

const data = matches(samples[0], "2026-12-29", true);
const get = (id: string) => data.find((x) => x.id === id)!;

describe("local experience discovery", () => {
  it("keeps US sites, multi-state labs and online study separate", () => {
    const afrl = get("us-afrl-scholars");
    expect(locationMatches(afrl, "US sites", "CA")).toBe(true);
    expect(locationMatches(afrl, "Online", "CA")).toBe(false);
    expect(locationMatches(get("us-cdc-online-summer-course"), "Online", "CA")).toBe(true);
    expect(locationMatches(get("us-aeop-gems"), "Online", "MD")).toBe(false);
    const nist = get("us-nist-ship");
    for (const state of ["MD", "CO"]) {
      expect(locationMatches(nist, state, state)).toBe(true);
      expect(locationMatches(nist, "Other states", state)).toBe(false);
    }
    expect(locationMatches(nist, "Other states", "WY")).toBe(true);
  });
  it("counts the high school catalog once per state and excludes past and unlisted stages", () => {
    const eligibleForBrowse = data.filter(
      (x) => x.kind === "Experience" && !x.laterStage && !x.archived && !x.expired && !x.priorityPassed,
    );
    for (const state of states) {
      const groups = experienceGroups(data, state);
      expect(groups.reduce((n, g) => n + g.count, 0)).toBe(eligibleForBrowse.length);
      expect(groups[0].count).toBe(eligibleForBrowse.filter((x) => x.states.includes(state)).length);
    }
    const ca = experienceGroups(data, "CA");
    expect(ca[0].count).toBe(0);
    expect(ca.find((g) => g.region === "US sites")!.count).toBeGreaterThan(0);
  });
  it("allows unknown dates for discovery and suppresses past deadlines, priority cutoffs and archives", () => {
    const afrl = get("us-afrl-scholars");
    expect(beforeCutoff(get("us-nist-ship"))).toBe(true);
    for (const key of ["expired", "priorityPassed", "archived"]) {
      expect(beforeCutoff({ ...afrl, [key]: true })).toBe(false);
    }
    expect(experienceGroups(data, "").map((g) => g.region)).toEqual(["US sites", "Online"]);
  });
});
