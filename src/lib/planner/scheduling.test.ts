import { describe, expect, it } from "vitest";
import { matches } from "./matches";
import { samples, type Student } from "./model";
import { candidates, record, weekly } from "./week";

const [junior, , senior] = samples;
const dualCredit = "ky-dual-credit-scholarship";
const home: Student = {
  ...junior,
  profile: { ...junior.profile, state: "KY", school: "Home school" },
  saved: [dualCredit],
};

describe("Kentucky dual credit terms", () => {
  function listing(day: string, student = home) {
    return matches(student, day).find((x) => x.id === dualCredit);
  }
  it("switches term after the fall home-school deadline and closes after spring", () => {
    expect(listing("2026-10-01")).toMatchObject({ active: true, date: "2026-10-01" });
    expect(listing("2026-10-02")).toMatchObject({ active: true, date: "2027-03-01" });
    expect(listing("2027-03-01")?.milestone).toContain("spring home-school");
    expect(listing("2027-03-02")).toMatchObject({
      active: false,
      date: undefined,
      milestone: undefined,
      status: "Closed",
    });
    expect(candidates(home, "2027-03-02").some((t) => t.id === dualCredit)).toBe(false);
  });
  it("leaves timing to the school for public and private students", () => {
    for (const school of ["Public", "Private"] as const) {
      const student = { ...home, profile: { ...home.profile, school } };
      expect(listing("2027-03-02", student)).toMatchObject({ date: undefined, active: true });
    }
  });
});

describe("weekly provider dates", () => {
  const id = "mi-fostering-futures-scholarship";
  const student: Student = { ...senior, profile: { ...senior.profile, state: "MI" }, saved: [id] };
  const today = "2026-12-29";

  it("separates the suggested action day from the provider’s priority date", () => {
    const task = weekly(student, today).find((t) => t.id === id);
    expect(task).toMatchObject({ due: today, deadline: "2026-12-31", canSnooze: false });
    expect(task?.providerDate?.milestone).toContain("Priority 2026-12-31");
    expect(task?.providerDate?.checked).toBe("2026-09-29");
  });
  it("refuses to snooze past a date and recovers older invalid snoozes", () => {
    expect(record(student, id, "later", today)).toEqual(student);
    const restored = { ...student, events: [{ id, result: "later" as const, day: today }] };
    expect(weekly(restored, today)).toEqual(weekly(student, today));
    expect(weekly(student, "2027-01-01").some((t) => t.id === id)).toBe(false);
  });
  it("permits a Sunday snooze when the date is next Monday, then schedules it that day", () => {
    const sunday = "2027-02-28";
    expect(weekly(home, sunday).find((t) => t.id === dualCredit)?.canSnooze).toBe(true);
    const snoozed = record(home, dualCredit, "later", sunday);
    expect(weekly(snoozed, sunday).some((t) => t.id === dualCredit)).toBe(false);
    expect(weekly(snoozed, "2027-03-01")[0]).toMatchObject({
      id: dualCredit,
      due: "2027-03-01",
      canSnooze: false,
    });
  });
  it("uses the next round or final date and retains earlier nomination warnings", () => {
    const task = (state: string, date: string, id: string, sample = senior) =>
      candidates({ ...sample, profile: { ...sample.profile, state } }, date).find((t) => t.id === id);
    expect(task("IL", today, "us-army-rotc-scholarship")?.providerDate?.milestone).toBe(
      "Application round 2027-01-18",
    );
    expect(task("MO", "2027-02-02", "mo-access-missouri-grant")?.providerDate?.milestone).toBe(
      "Final deadline 2027-04-01",
    );
    expect(task("KY", today, "ky-governors-scholars-program", junior)?.providerDate?.milestone).toContain(
      "earlier deadline",
    );
  });
});
