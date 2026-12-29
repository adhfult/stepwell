import { it, expect } from "vitest";
import { blank, fields, samples, student } from "./model";
import { rank, scenarios, trials, matchPrograms } from "./paths";
import { weekly } from "./week";
import { cycleMatcher } from "./cycle-matches";
import { cycles } from "./cycles";
import { plans, nextMoves } from "./aspirations";
const day = "2026-12-29";

it("keeps old answers, bookmarks and single strengths on upgrade", () => {
  const s = blank();
  const old = {
    ...s,
    saved: ["bookmark"],
    answers: [0, 1, 2, 3, 4, 5, -1, 5],
    profile: {
      name: "A",
      grade: 10,
      year: 2029,
      state: "",
      school: "Skip",
      route: "Undecided",
      interests: ["Design"],
      limits: [],
      minutes: 30,
      age: "Skip",
      strength: "Math",
    },
  };
  const restored = student.parse(old);
  expect(restored.profile.strengths).toEqual(["Math"]);
  expect(restored.profile.values).toEqual([]);
  expect(restored.saved).toEqual(old.saved);
  expect(restored.answers).toEqual(old.answers);
  expect(student.parse(restored)).toEqual(restored);
  expect(student.safeParse({ ...s, answers: [fields.length] }).success).toBe(false);
});
it("connects every field with a full quiz, a trial and a relevant program", () => {
  expect(fields).toHaveLength(18);
  for (const [i, field] of fields.entries()) {
    const s = blank();
    s.answers = Array(8).fill(i);
    expect(student.parse(s).answers).toEqual(s.answers);
    expect(rank(s)).toHaveLength(3);
    expect(rank(s)[0]).toMatchObject({ field, trial: trials[i], score: 16 });
    expect(rank(s)[0].url).toMatch(/^https:\/\/www.bls.gov\/ooh\//);
    expect(scenarios.every((row) => row[i + 1]?.length)).toBe(true);
    s.answers = [];
    s.profile.interests = [field];
    expect(matchPrograms(s).some((p) => p.recommended && p.fields.includes(field))).toBe(true);
  }
});
it("honors a chosen focus over old quiz results and drops it when deselected", () => {
  const s = structuredClone(samples[0]);
  s.profile.interests.push("Law & policy");
  s.profile.focus = "Law & policy";
  expect(rank(s)[0].name).toBe("Law and advocacy");
  expect(matchPrograms(s)[0].fields).toContain("Law & policy");
  s.profile.interests = [];
  expect(student.parse(s).profile.focus).toBeUndefined();
});
it("rewards a goal-aligned strength and value once and never infers a career from private text", () => {
  const s = blank();
  s.profile.goal = "Be a graphic designer";
  expect(rank(s)[0].score).toBe(0);
  s.profile.strengths = ["Helping others", "Listening"];
  s.profile.values = ["Fairness", "Helping people"];
  expect(rank(s).find((r) => r.field === "Public service")?.score).toBe(2);
  s.profile.goal = "a".repeat(121);
  expect(student.safeParse(s).success).toBe(false);
});
it("prioritizes desired opportunity types without excusing a grade conflict", () => {
  const s = blank();
  const x = { ...cycles.find((x) => x.type === "Internship" && x.status === "Confirmed open")!, grades: [12] };
  const before = cycleMatcher(s, day)(x);
  s.profile.experiences = ["Internship"];
  const fit = cycleMatcher(s, day)(x);
  expect(fit.score).toBeGreaterThan(before.score);
  expect(fit.suggested).toBe(false);
  expect(fit.reasons).toContain("Internship on your wish list");
});
it("supports non-degree goals and respects both weekly limits", () => {
  const s = blank();
  for (const plan of plans.slice(1)) {
    s.profile.plan = plan;
    expect(weekly(s, day).some((x) => x.title === nextMoves[plan])).toBe(true);
  }
  s.profile.nextStep = "Draft a set list";
  s.profile.minutes = 5;
  expect(weekly(s, day)).toMatchObject([{ title: s.profile.nextStep, minutes: 5 }]);
  s.profile.minutes = 180;
  expect(weekly(s, day).length).toBeLessThanOrEqual(3);
});
