import test from "node:test";
import assert from "node:assert/strict";
import { summarize, solve } from "./math.mjs";
const course = (grade, credit = 1, level = "Standard") => ({
  grade,
  credit,
  level,
});
const current = summarize([course("B", 1, "Honors"), course("A", 0.5, "AP")]);
test("weights by credit and course level", () =>
  assert.deepEqual(current, {
    credits: 1.5,
    points: 5,
    gpa: 5 / 1.5,
    weighted: 4,
  }));
test("no bonus for F", () =>
  assert.equal(summarize([course("F", 1, "IB")]).weighted, 0));
test("empty transcript", () => assert.equal(summarize([]).gpa, null));
test("reject invalid inputs", () => {
  assert.throws(() => summarize([course("A", 0)]));
  assert.throws(() => solve(current, 3, 0));
});
test("exact A boundary", () =>
  assert.deepEqual(solve(current, 3.5, 0.5), { required: 4, letter: "A" }));
test("fractional requirement rounds letter up", () =>
  assert.equal(solve(current, 3.4, 1).letter, "A"));
test("impossible", () => assert.equal(solve(current, 4, 1).letter, null));
test("floor at zero", () =>
  assert.deepEqual(solve(current, 1, 1), { required: 0, letter: "F" }));
