import { expect, it } from "vitest";
import { matches } from "./matches";
import { samples, student } from "./model";
import { candidates } from "./week";

const day = "2026-12-29";
const sample = samples[0];
const id = "us-afrl-scholars";
const item = matches(sample, day).find((x) => x.id === id)!;
function reviewed(outcome: string) {
  return student.parse({
    ...sample,
    saved: [id],
    sourceChecks: { [id]: { day, outcome, version: item.checked, milestone: item.milestone } },
  });
}
it("keeps disputed sources out of current leads and weekly actions without changing the source", () => {
  const s = reviewed("Changed or unavailable");
  expect(matches(s, day).find((x) => x.id === id)).toMatchObject({
    active: false,
    disputed: true,
    checked: item.checked,
  });
  expect(candidates(s, day).some((t) => t.id === id)).toBe(false);
  expect(matches(sample, day).find((x) => x.id === id)?.active).toBe(true);
});
it("reminds again in the final week and never reopens a closed record", () => {
  const s = reviewed("Same details");
  expect(candidates(s, day).some((t) => t.id === id)).toBe(false);
  expect(candidates(s, "2027-01-05").some((t) => t.id === id)).toBe(true);
  expect(candidates(s, "2027-01-12").some((t) => t.id === id)).toBe(false);
  s.sourceChecks![id].version = "2025-09-29";
  expect(matches(s, day).find((x) => x.id === id)?.recentlyChecked).toBe(false);
});
it("schedules an identified subject deficit within the existing academic action slot", () => {
  const s = student.parse({
    ...sample,
    book: {
      ...sample.book,
      requirements: {
        source: "Fictional handbook",
        subjects: [{ id: 1, name: "Math", credits: 3, minimum: "C" }],
      },
    },
  });
  expect(candidates(s, day).some((t) => t.title === "Review Math credits")).toBe(true);
});
