import { describe, expect, it } from "vitest";
import { blank, fields, samples, student, type Student } from "./model";
import { calculate, goalText } from "./academic";
import { matches, plus, monday, days } from "./matches";
import { rank, matchPrograms, programs } from "./paths";
import { record, weekly } from "./week";
const day = "2026-12-29";
const [jordan, riley, alex] = samples;
const book = jordan.book;
describe("planner grade scenarios", () => {
  it("checks the three example projections independently", () => {
    expect(calculate(book)).toMatchObject({
      unweighted: 3.5,
      weighted: 23.5 / 6,
      required: 3.8,
      result: { kind: "grade", grade: "A" },
      projected: 32 / 9,
      best: 33 / 9,
      earned: 6,
      planned: 3,
    });
    const fewer = book.courses.map((c, i) => (i === 7 ? { ...c, estimate: "B" as const } : c));
    expect(calculate({ ...book, courses: fewer }).projected).toBeCloseTo(31 / 9);
  });
  it("projects cumulative terms and workload separately", () => {
    const p = calculate(book).periods;
    expect(p.map((t) => t.estimated)).toEqual([false, false, true]);
    expect(p.map((t) => t.load)).toEqual([0, 0, 10]);
    expect(p[0].gpa).toBeCloseTo(10 / 3);
  });
  it("supports fractional credits, a failed course, and independent bonuses", () => {
    const c = book.courses[0];
    const result = calculate({
      ...book,
      weights: { ...book.weights, honors: 0.25 },
      courses: [
        { ...c, credits: 0.5 },
        { ...c, grade: "F" },
        { ...c, grade: "B+" },
      ],
    });
    expect(result.weighted).toBeCloseTo((4.25 * 0.5 + 3.55) / 2.5);
    expect(result.earned).toBe(1.5);
    expect(result.graded).toBe(2.5);
  });
  it("rounds required average up and compares the goal before rounding", () => {
    const d = calculate({
      ...book,
      target: 3.61,
      courses: book.courses.slice(0, 3).concat(book.courses.slice(6, 8)),
    });
    expect(d.required).toBe(4.03);
    expect(d.result?.kind).toBe("unreachable");
  });
  it("uses a weighted target with planned course bonuses", () => {
    const a = calculate({ ...book, target: 4, scale: "weighted" });
    expect(a.required).toBe(4.17);
    expect(a.result).toEqual({ kind: "grade", grade: "A-" });
    expect(a.best).toBeCloseTo(37 / 9);
  });
  it("has no invented GPA or solution on an empty record", () => {
    expect(calculate(blank().book)).toMatchObject({
      current: null,
      required: null,
      projected: null,
      result: null,
    });
    expect(goalText(blank().book)).toMatch(/Add planned/);
  });
  it("rejects invalid stored transcripts", () => {
    for (const credits of [0, -1, NaN, Infinity, 100])
      expect(
        student.safeParse({ ...jordan, book: { ...book, courses: [{ ...book.courses[0], credits }] } }).success,
      ).toBe(false);
    expect(student.safeParse({ ...jordan, book: { ...book, target: 4.1 } }).success).toBe(false);
  });
});
describe("recommendations and evidence", () => {
  it("keeps exactly three distinct paths for every example", () => {
    for (const s of [...samples, blank()]) expect(new Set(rank(s).map((x) => x.name)).size).toBe(3);
    expect(samples.map((x) => rank(x)[0].field)).toEqual([fields[0], fields[5], fields[3]]);
    expect(rank(blank()).every((x) => x.reasons.length === 0)).toBe(true);
  });
  it("changes program ordering with route and location", () => {
    expect(matchPrograms(jordan)[0].location).toBe("IL");
    expect(matchPrograms(riley)[0].route).toBe("Apprenticeship");
    expect(matchPrograms(alex)[0].location).toBe("Online");
    expect(programs.length).toBeGreaterThanOrEqual(10);
    expect(programs.every((x) => new URL(x.url).protocol === "https:")).toBe(true);
  });
  it("keeps dated sponsor records and differentiates deadline kinds", () => {
    const rows = matches(jordan, day);
    expect(rows).toHaveLength(302);
    for (const x of rows) {
      expect(x.official).toMatch(/^https:\/\//);
      expect(x.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const attr of [x.deadline, x.fee, x.eligibility, x.effort, x.fit[0], x.sponsor])
        expect(attr.length).toBeGreaterThan(0);
    }
    expect(rows.find((x) => x.id === "pv-vfw-voice-of-democracy")?.status).toBe("Closed");
    expect(rows.find((x) => x.id === "pv-coca-cola-scholars")?.status).toBe("Future option");
    expect(rows.find((x) => x.id === "us-afrl-scholars")?.stale).toBe(true);
    expect(rows.find((x) => x.id === "us-cdc-online-summer-course")?.freeParticipation).toBe(true);
  });
  it("checks the precise deadline and avoids inventing a new annual date", () => {
    const afrl = (date: string) => matches(jordan, date).find((x) => x.id === "us-afrl-scholars");
    expect(afrl("2027-01-11")?.active).toBe(true);
    expect(afrl("2027-01-12")?.active).toBe(false);
    expect(matches(alex, day).find((x) => x.id === "pv-coca-cola-scholars")?.date).toBeUndefined();
  });
  it("responds to GPA, grade, age, state and missing facts", () => {
    const low: Student = { ...alex, book: { ...book, courses: [{ ...book.courses[2], grade: "C" }] } };
    const find = (s: Student, id: string) => matches(s, day).find((t) => t.id === id);
    expect(find(low, "us-army-rotc-scholarship")?.active).toBe(false);
    expect(find(alex, "us-army-rotc-scholarship")?.active).toBe(true);
    expect(find(riley, "il-map-grant")?.status).toBe("Outside criteria");
    expect(find(riley, "us-afrl-scholars")?.active).toBe(false);
    expect(find(blank(), "il-chicago-youth-works")?.missing).toContain("Chicago residency");
  });
});
describe("weekly planner", () => {
  it("handles Sundays and year boundaries", () => {
    expect(monday("2027-01-03")).toBe("2026-12-28");
    expect(plus("2026-12-31", 1)).toBe("2027-01-01");
    expect(days("2027-03-13", "2027-03-15")).toBe(2);
  });
  it("respects budgets, three slots and sponsor cutoffs", () => {
    for (const s of [...samples, blank()])
      for (const minutes of [5, 10, 15, 20, 30, 60, 180]) {
        const tasks = weekly({ ...s, profile: { ...s.profile, minutes } }, day);
        expect(tasks.length).toBeGreaterThan(0);
        expect(tasks.length).toBeLessThanOrEqual(3);
        expect(tasks.reduce((n, x) => n + x.minutes, 0)).toBeLessThanOrEqual(minutes);
        expect(tasks.every((t) => !t.deadline || t.due <= t.deadline)).toBe(true);
      }
  });
  it("carries progress across reloads, resets weekly, and honors undo", () => {
    const id = weekly(jordan, day)[0].id;
    for (const result of ["done", "later", "dismiss", "swap"] as const) {
      const s = record(jordan, id, result, day);
      const restored = student.parse(JSON.parse(JSON.stringify(s)));
      expect(weekly(restored, day).some((x) => x.id === id)).toBe(result === "done");
      if (result === "later") expect(weekly(restored, plus(day, 7))[0].id).toBe(id);
      if (result === "dismiss" || result === "done")
        expect(weekly(restored, plus(day, 7)).some((x) => x.id === id)).toBe(false);
      expect(weekly(record(s, id, null, day), day)).toEqual(weekly(jordan, day));
    }
  });
  it("does not recommend expired saved opportunities", () => {
    expect(
      weekly({ ...jordan, saved: ["us-afrl-scholars"] }, "2027-01-12").some((x) => x.id === "us-afrl-scholars"),
    ).toBe(false);
  });
});

describe("planning safeguards", () => {
  it("checks grade thresholds across 1,002 weighted and unweighted goals", () => {
    // One completed B worth two credits and one future AP credit.
    const future = { ...book.courses[6], credits: 1 };
    const courses = [{ ...book.courses[2], credits: 2 }, future];
    const points = [7, 10, 13, 17, 20, 23, 27, 30, 33, 37, 40];
    const letters = ["D-", "D", "D+", "C-", "C", "C+", "B-", "B", "B+", "A-", "A"];
    for (const scale of ["weighted", "unweighted"] as const) {
      for (let hundredths = 0; hundredths <= 500; hundredths++) {
        const target = hundredths / 100;
        const { result } = calculate({ ...book, courses, scale, target });
        const index = points.findIndex((n) => 600 + 10 * n + (scale === "weighted" ? 100 : 0) >= hundredths * 3);
        if (index === -1) expect(result?.kind).toBe("unreachable");
        else if (index === 0) expect(result?.kind).toBe("any");
        else expect(result).toEqual({ kind: "grade", grade: letters[index] });
      }
    }
  });
  it("uses personal net prices without assuming missing costs are zero", () => {
    const first = matchPrograms(jordan)[0];
    expect(first.cost).toBe("Net cost unknown");
    const s = {
      ...jordan,
      profile: { ...jordan.profile, budget: 10000 },
      prices: { [first.id]: { amount: 12000, day } },
    };
    const compared = matchPrograms(s);
    expect(compared[0].id).not.toBe(first.id);
    expect(compared.find((x) => x.id === first.id)?.gaps.join()).toContain("$2,000 over");
    expect(new Set(compared.map((x) => x.id)).size).toBe(compared.length);
  });
  it("connects finished classes to programs without deciding admission", () => {
    const statistics = matchPrograms(jordan).find((x) => x.title === "Statistics");
    expect(statistics?.reasons).toContain("Builds on your A in Algebra II");
    expect(statistics?.reasons.join()).not.toContain("Chemistry");
  });
  it("retires very old sources rather than recycling a deadline", () => {
    const rows = matches(jordan, "2028-01-01");
    expect(
      rows.every((x) => !x.active && x.status === "Archived" && x.deadline.includes("Check the sponsor")),
    ).toBe(true);
    expect(weekly(jordan, "2028-01-01").every((x) => x.to !== "Opportunities")).toBe(true);
  });
  it("includes a saved program and never sets an initial due day in the past", () => {
    const id = matchPrograms(jordan).at(-1)!.id;
    const tasks = weekly({ ...jordan, saved: [id] }, "2027-01-02");
    expect(tasks.some((t) => t.id === id)).toBe(true);
    expect(tasks.every((t) => t.due >= "2027-01-02")).toBe(true);
  });
});
