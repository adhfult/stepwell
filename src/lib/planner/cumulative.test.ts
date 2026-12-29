import { describe, it, expect } from "vitest";
import { calculate } from "./academic";
import { academics, blank, samples, states, student } from "./model";
import { matchPrograms } from "./paths";
import { schoolDirectory } from "./colleges";
import { campusPrograms } from "./campusPrograms";
import { candidates } from "./week";
import { challenges } from "./challenges";
import { matches } from "./matches";
const { colleges } = schoolDirectory();
const book = blank().book;
const prior = { label: "Fall", unweighted: 3, weighted: 3.5, credits: 6, earned: 5 };
const next = { label: "Spring", unweighted: 4, credits: 2 };
const course = samples[0].book.courses[0];
describe("cumulative GPA", () => {
  it("combines unequal terms by credits, counts completed credits separately and handles optional weighting", () => {
    const r = calculate({ ...book, history: [prior, next] });
    expect(r).toMatchObject({
      graded: 8,
      earned: 5,
      unweighted: 26 / 8,
      weighted: 29 / 8,
      projected: 26 / 8,
      required: null,
    });
  });
  it("carries prior grades through each term, excluding planned grades from actuals", () => {
    const r = calculate({
      ...book,
      history: [prior],
      courses: [
        { ...course, credits: 0.5, grade: "F" },
        { ...course, grade: null, estimate: "B", term: "Spring" },
      ],
    });
    expect(r.current).toBeCloseTo(18 / 6.5);
    expect(r.weighted).toBeCloseTo(21 / 6.5);
    expect(r.earned).toBe(5);
    expect(r.periods[0].termGpa).toBe(0);
    expect(r.periods[1].termGpa).toBeNull();
    expect(r.periods[1].cumulative).toBeCloseTo(18 / 6.5);
    expect(r.periods[1].gpa).toBeCloseTo(21 / 7.5);
  });
  it("uses the prior balance in both target solvers and keeps an actual zero", () => {
    const plan = {
      ...book,
      history: [prior],
      courses: [{ ...course, grade: null, type: "ap" as const, credits: 2, estimate: "B" as const }],
    };
    expect(calculate({ ...plan, target: 3.25 })).toMatchObject({
      required: 4,
      result: { kind: "grade", grade: "A" },
      best: 3.25,
    });
    expect(calculate({ ...plan, target: 3.26 }).result?.kind).toBe("unreachable");
    expect(calculate({ ...plan, scale: "weighted", target: 3.625 })).toMatchObject({
      required: 4,
      result: { kind: "grade", grade: "B" },
      projected: 3.625,
    });
    expect(calculate({ ...book, history: [{ ...prior, unweighted: 0, weighted: 0 }] }).current).toBe(0);
  });
  it("validates incomplete histories and loads older plans", () => {
    for (const part of [
      { label: " " },
      { credits: 0 },
      { unweighted: NaN },
      { weighted: 6.1 },
      { unweighted: 4.1 },
      { earned: 7 },
    ]) {
      expect(academics.safeParse({ ...book, history: [{ ...prior, ...part }] }).success).toBe(false);
    }
    expect(academics.parse(book)).toEqual(book);
    expect(student.parse({ ...blank(), book: { ...book, history: [prior] } }).book.history).toEqual([prior]);
  });
});
describe("expanded discovery", () => {
  it("covers every state with unique, savable programs and matching school references", () => {
    const rows = matchPrograms(samples[0]);
    expect(rows).toHaveLength(106);
    expect(new Set(rows.map((r) => r.id)).size).toEqual(rows.length);
    expect(states.every((st) => rows.some((r) => r.location === st))).toBe(true);
    expect(rows.every((r) => r.id.length <= 100)).toBe(true);
    for (const row of campusPrograms)
      expect(colleges.find((c) => c.name === row.school && c.url === row.url)?.reference?.state).toEqual(
        row.location,
      );
  });
  it("keeps undated leads distinct from sponsor records and actions", () => {
    const saved = challenges.map((c) => c.id);
    expect(new Set(saved).size).toBe(18);
    const s = { ...samples[0], saved };
    const today = "2026-12-29";
    expect(challenges.every((c) => new URL(c.url).protocol === "https:" && c.topics.length > 0)).toBe(true);
    expect([...matches(s, today, true), ...candidates(s, today)].some((x) => saved.includes(x.id))).toBe(false);
  });
  it("does not treat a location or route match as evidence of an interest", () => {
    const s = blank();
    s.profile.state = "IL";
    s.profile.route = "Bachelor’s";
    expect(matchPrograms(s).some((x) => x.recommended)).toBe(false);
  });
});
