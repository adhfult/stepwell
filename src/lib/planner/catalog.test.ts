import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { records, ruleIds } from "./catalog";
import { matches } from "./matches";
import { samples, blank, states, grades, type Student } from "./model";
import { weekly } from "./week";
import { FILES, siteSchema } from "../scholarships/local";
const today = "2026-12-29";
const [jordan, , alex] = samples;
function item(id: string, student: Student = alex, day = today) {
  const found = matches(student, day).find((x) => x.id === id);
  if (!found) throw Error(id);
  return found;
}
function inState(state: string, grade = 11): Student {
  return { ...jordan, profile: { ...jordan.profile, state, grade, year: 2039 - grade } };
}
describe("source coverage", () => {
  it("includes every high-school listing exactly once with its original source and check date", () => {
    const raw = ["programs", "scholarships"]
      .flatMap((dir) => {
        const root = new URL("../../../data/" + dir + "/", import.meta.url);
        return readdirSync(root)
          .filter((file) => file.endsWith(".json"))
          .flatMap((file) => JSON.parse(readFileSync(new URL(file, root), "utf8")) as typeof records);
      })
      .filter((x) => x.stages.includes("high_school"));
    const byId = new Map(raw.map((x) => [x.id, x]));
    expect(byId.size).toBe(raw.length);
    expect(records.map((x) => x.id).sort()).toEqual([...byId.keys()].sort());
    expect(ruleIds.filter((id) => !byId.has(id))).toEqual([]);
    for (const x of matches(jordan, today)) {
      const raw = byId.get(x.id)!;
      expect([x.title, x.official, x.checked, x.sponsor]).toEqual([
        raw.title,
        raw.url,
        raw.checked_at,
        raw.sponsor,
      ]);
      expect(x.eligibility).toContain("rules" in raw ? raw.rules.other : raw.who_text);
      expect(new URL(x.official).protocol).toBe("https:");
      expect(Date.parse(x.checked)).toBeLessThanOrEqual(Date.parse(today));
      expect(x.checked).toBe(new Date(x.checked).toISOString().slice(0, 10));
    }
  });
  it("separates grants, experiences and directory pages", () => {
    expect(records.filter((x) => "rules" in x)).toHaveLength(226);
    expect(records.filter((x) => "states" in x)).toHaveLength(76);
    const sites = Object.values(FILES)
      .flat()
      .map((x) => siteSchema.parse(x));
    expect(sites.filter((x) => x.kind === "college")).toHaveLength(103);
    expect(sites.filter((x) => x.kind === "foundation")).toHaveLength(103);
    expect(new Set(sites.map((x) => x.id)).size).toBe(206);
  });
  it("checks state and grade boundaries across all 204 combinations", () => {
    for (const state of states) {
      for (const grade of grades) {
        const s = inState(state, grade);
        const rows = matches(s, today);
        expect(
          rows.some((x) => x.kind === "Funding" && x.states.includes(state)),
          state,
        ).toBe(true);
        const active = rows.filter((x) => x.active);
        expect(
          active.every((x) => !x.states.length || x.states.includes(state)),
          state,
        ).toBe(true);
        const actions = weekly(s, today);
        expect(actions.length).toBeLessThanOrEqual(3);
        expect(
          actions.filter((x) => x.to === "Opportunities").every((t) => active.some((x) => x.id === t.id)),
        ).toBe(true);
      }
    }
    expect(
      matches(blank(), today)
        .filter((x) => x.active)
        .every((x) => !x.states.length),
    ).toBe(true);
  }, 20000);
});
describe("deadline and eligibility evidence", () => {
  it("keeps all physical locations and excludes a middle-school-only virtual camp", () => {
    expect(item("us-nist-ship", inState("CO")).active).toBe(true);
    expect(item("us-nist-ship", inState("MD")).active).toBe(true);
    expect(item("us-aeop-gems", inState("TX"))).toMatchObject({ remote: false, active: true });
    expect(item("us-aeop-gems", inState("TX", 12)).active).toBe(false);
  });
  it("never makes up a single scale for a partial or subject-specific GPA", () => {
    const weighted = {
      ...alex,
      book: { ...alex.book, courses: [{ ...alex.book.courses[0], grade: "B" as const, type: "honors" as const }] },
    };
    expect(item("pv-gates-scholarship", weighted).fit.join()).toContain("weighted GPA reaches 3.30");
    expect(item("fl-bright-futures-academic-scholars", inState("FL", 12)).missing.join()).toContain("GPA scale");
    expect(item("ky-work-ready-dual-credit", inState("KY", 9)).active).toBe(true);
    expect(item("ma-herter-memorial-scholarship", inState("MA", 12)).active).toBe(false);
  });
  it("does not mistake priority dates for final dates", () => {
    const id = "mo-access-missouri-grant",
      s = inState("MO", 12);
    expect(item(id, s, "2027-02-01").date).toBe("2027-02-01");
    expect(item(id, s, "2027-02-02").date).toBe("2027-04-01");
    expect(item(id, s, "2027-04-02").status).toBe("Closed");
    expect(item("mi-fostering-futures-scholarship", inState("MI", 12), "2027-01-01").status).toBe(
      "Priority date passed",
    );
    expect(item("ut-opportunity-scholarship", inState("UT", 12), "2027-01-30").date).toBe("2027-03-18");
  });
  it("finds later rounds but does not extend a deadline using a follow-up FAFSA date", () => {
    expect(item("us-army-rotc-scholarship").date).toBe("2027-01-18");
    expect(item("us-army-rotc-scholarship", alex, "2027-01-19").date).toBe("2027-03-08");
    expect(item("us-army-rotc-scholarship", alex, "2027-03-09").status).toBe("Closed");
    expect(item("tn-promise", inState("TN", 12)).status).toBe("Closed");
  });
  it("keeps deadline exceptions specific to the student", () => {
    expect(item("ok-oklahomas-promise", inState("OK", 9)).date).toBeUndefined();
    expect(item("ok-oklahomas-promise", inState("OK", 12)).date).toBe("2026-12-31");
    const ky = inState("KY");
    expect(item("ky-dual-credit-scholarship", ky).date).toBeUndefined();
    ky.profile.school = "Home school";
    expect(item("ky-dual-credit-scholarship", ky).date).toBe("2027-03-01");
  });
  it("keeps free participation separate from a waived application fee", () => {
    expect(item("us-cdc-online-summer-course")).toMatchObject({ freeParticipation: true, fee: "Unverified" });
    expect(item("us-aeop-gems")).toMatchObject({ freeParticipation: true, fee: "Unverified" });
    expect(item("nc-summer-ventures-science-math").fee).toContain("No application fee");
    expect(item("pv-coca-cola-scholars").feeKind).toBe("unknown");
    expect(item("pv-coca-cola-scholars").missing.join()).toContain("GPA scale");
  });
  it("distinguishes old, expired and uncertain dates and keeps unknown fees unknown", () => {
    expect(item("us-afrl-scholars", jordan, "2026-12-28").stale).toBe(false);
    expect(item("us-afrl-scholars", jordan).stale).toBe(true);
    expect(item("us-afrl-scholars", jordan).fee).toBe("Unverified");
    expect(item("us-cdc-online-summer-course", jordan).date).toBeUndefined();
    expect(item("us-afrl-scholars", jordan, "2027-09-30").status).toBe("Archived");
  });
});
