import { expect, it } from "vitest";
import { monday, weeklyActions, type WeeklyPlan } from "./weekly";

const today = "2027-01-01";
const item = { id: "a", title: "Ask a teacher", due_on: null, academic_year: null, done: false, done_on: null };
const review: WeeklyPlan["reviews"][number] = {
  id: "b",
  title: "Sample award",
  kind: "scholarship",
  fee: null,
  deadline: null,
  reviewed_on: null,
};

it("does not invent filler and skips expired listings and future school years", () => {
  expect(weeklyActions({ items: [], reviews: [] }, today)).toEqual([]);
  expect(
    weeklyActions(
      { items: [{ ...item, academic_year: 2028 }], reviews: [{ ...review, deadline: "2026-12-31" }] },
      today,
    ),
  ).toEqual([]);
});

it("caps a large saved plan at three and keeps completions in the same week's slots", () => {
  const reviews = Array.from({ length: 20 }, (_, i) => ({ ...review, id: String(i).padStart(2, "0") }));
  expect(weeklyActions({ items: [item], reviews }, today).map((a) => a.id)).toEqual(["a", "00", "01"]);
  reviews[0].reviewed_on = today;
  const done = { ...item, done: true, done_on: today };
  const actions = weeklyActions({ items: [done], reviews }, today);
  expect(actions.map((a) => a.done)).toEqual([true, true, false]);
  reviews[1].reviewed_on = today;
  expect(weeklyActions({ items: [done], reviews }, today).map((a) => a.done)).toEqual([true, true, true]);
});

it("renews reviews on Monday but retires finished personal steps", () => {
  expect(monday(today)).toBe("2026-12-28");
  const plan = { items: [{ ...item, done: true, done_on: today }], reviews: [{ ...review, reviewed_on: today }] };
  expect(weeklyActions(plan, "2027-01-03").map((a) => a.done)).toEqual([true, true]);
  expect(weeklyActions(plan, "2027-01-04").map((a) => a.done)).toEqual([false]);
});

it("prioritizes known deadlines and makes fee uncertainty actionable", () => {
  const rows = weeklyActions(
    { items: [item], reviews: [review, { ...review, id: "z", deadline: today, fee: 250 }] },
    today,
  );
  expect(rows.map((a) => a.id)).toEqual(["z", "a", "b"]);
  expect(rows[0].detail).toContain("waiver");
  expect(rows[2].detail).toContain("Check the application fee");
});

it("gives other saved listings a turn when the week changes", () => {
  const reviews = ["a", "b", "c", "d"].map((id) => ({ ...review, id, reviewed_on: id === "d" ? null : today }));
  expect(weeklyActions({ items: [], reviews }, "2027-01-04").map((a) => a.id)).toEqual(["d", "a", "b"]);
});
