import { parse } from "csv-parse/browser/esm/sync";
import { z } from "zod";
import csv from "../../../data/discovery/cycles.csv?raw";
import { fields, states, type Student } from "./model";
import { days, plus } from "./matches";

const sources: Record<string, string> = {
  cs: "https://github.com/anudabke/girls-in-cs-website/blob/efa267df31092538c39c797e2c37be841e32d940/docs/assets/data/opportunities.json",
  ny: "https://github.com/sebastian-orozco/nyc-student-opportunities/blob/f77316fcbaefd0f8a3d0ad61d66ee95888573fa0/README.md",
  research:
    "https://github.com/1998x-stack/High-School-Research-Programs/blob/731220cfd912e07c135c5b68adf6622c33d65685/data/global-2026-2027.json",
  tiger:
    "https://github.com/tigerhacks-gcds/tigerhacks-web/blob/fd5e484ad12efc809821e3644d44c5a17198c2f9/register/index.html",
  cocoa: "https://github.com/hackclub/cocoa/blob/70a2031dc36ee566f80af4e2b3e664ffd8cbe4af/src/pages/",
};
const text = z.string().trim().min(1).max(500);
const date = z.union([z.iso.date(), z.literal("")]);
const secure = z.url({ protocol: /^https$/ }).refine((s) => {
  const u = new URL(s);
  return !u.username && !u.password;
});
const schema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9-]{1,100}$/),
    title: text,
    provider: text,
    type: z.enum(["Research", "Program", "Funding", "Award", "Internship", "Competition", "Workshop"]),
    subject: z.enum([...fields, "General"]),
    location: text,
    eligibility: text,
    url: secure,
    source: z.enum(["cs", "ny", "research", "cs+research", "cs+ny", "cocoa", "tiger", "provider"]),
    sourceDate: z.iso.date(),
    checked: z.iso.date(),
    opens: date,
    deadline: date,
    event: date,
    fee: text,
    cost: text,
    grades: z
      .string()
      .regex(/^(?:(?:9|10|11|12)(?: (?:9|10|11|12))*)?$/)
      .default("")
      .transform((x) => (x ? x.split(" ").map(Number) : [])),
    states: z
      .string()
      .default("")
      .transform((x) => (x ? x.split(" ") : []))
      .refine((a) => a.every((st) => states.includes(st))),
    localOnly: z
      .enum(["yes", ""])
      .default("")
      .transform((x) => x === "yes"),
    format: z.enum(["online", "in-person", "hybrid", ""]).default(""),
    status: z.enum(["Reported", "Signup advertised", "Confirmed open", "Closed"]),
  })
  .refine((x) => !x.localOnly || x.states.length > 0, "Local restrictions need a state.")
  .refine(
    (x) =>
      x.checked >= x.sourceDate &&
      (!!x.deadline || !!x.event) &&
      (!x.opens || x.opens <= (x.deadline || x.event)) &&
      (!x.deadline || !x.event || x.deadline <= x.event),
    "Check the date order and supply a deadline or event date.",
  )
  .refine(
    (x) =>
      x.status !== "Confirmed open" ||
      (x.source === "provider" &&
        x.checked === x.sourceDate &&
        x.opens <= x.checked &&
        !!x.deadline &&
        x.checked <= x.deadline),
    "Only a current provider check can confirm an opening.",
  )
  .refine(
    (x) =>
      x.status !== "Signup advertised" || x.source === "cocoa" || x.source === "tiger" || x.source === "provider",
    "Signup requires organizer evidence.",
  );
export function readCycles(content: string) {
  const records = z
    .array(schema)
    .min(1)
    .parse(parse(content, { bom: true, columns: true, skip_empty_lines: true, trim: true }));
  const ids = new Set<string>();
  return records.map((x) => {
    if (ids.has(x.id)) throw new Error("Duplicate cycle " + x.id);
    ids.add(x.id);
    const evidence = x.source
      .split("+")
      .map((k) =>
        k === "provider" ? x.url : k === "cocoa" ? sources.cocoa + x.id.slice(6) + "/index.astro" : sources[k],
      );
    return { ...x, id: "cycle-" + x.id, evidence };
  });
}
export const cycles = readCycles(csv);
export type Cycle = (typeof cycles)[number];
export function cycleStatus(x: Cycle, today: string) {
  const age = days(x.checked, today);
  if (x.status === "Closed") return "Closed by provider";
  if (x.deadline && x.deadline < today) return "Deadline passed";
  if (x.event && x.event <= today) return "Event started";
  if (age < 0 || age > 90 || days(x.sourceDate, today) > 120) return "Needs new evidence";
  if (x.opens > today) return "Upcoming";
  if (x.status === "Confirmed open" && age <= 7) return "Confirmed open";
  if (x.status === "Signup advertised" && age <= 30 && days(x.sourceDate, today) <= 30) return "Signup advertised";
  return "Check availability";
}
export const inCycle = (x: Cycle, day: string) =>
  ["Signup advertised", "Check availability", "Confirmed open"].includes(cycleStatus(x, day));
export const programTypes = new Set(["Research", "Internship", "Program", "Workshop"]);
export function datedRows(today: string, student?: Student) {
  return cycles
    .filter((x) => inCycle(x, today) && (!student || !cycleReview(x, student, today).disputed))
    .sort((a, b) => (a.deadline || a.event).localeCompare(b.deadline || b.event));
}

// A personal review is scoped to a particular source version and application window.
export function cycleReview(x: Cycle, s: Student, today: string) {
  const milestone = [x.opens, x.deadline, x.event, x.sourceDate, x.status].join("|");
  const review = s.sourceChecks?.[x.id];
  const current =
    review &&
    review.version === x.checked &&
    review.milestone === milestone &&
    review.day <= today &&
    review.day >= x.checked;
  return {
    id: x.id,
    checked: x.checked,
    deadline: x.deadline,
    milestone,
    review,
    disputed: !!current && review.outcome === "Changed or unavailable",
    recentlyChecked: !!current && review.outcome === "Same details" && days(review.day, today) <= 7,
  };
}

export function reviewBy(x: Cycle) {
  // Review before a status change, opening, cutoff, or evidence expiry.
  return [
    plus(x.checked, x.status === "Confirmed open" ? 8 : x.status === "Signup advertised" ? 31 : 91),
    plus(x.sourceDate, x.status === "Signup advertised" ? 31 : 121),
    x.opens > x.checked ? x.opens : "",
    x.deadline,
    x.event,
  ]
    .filter(Boolean)
    .sort()[0];
}

export function reviewQueue(rows: Cycle[], today: string) {
  return rows
    .map((x) => {
      const status = cycleStatus(x, today);
      const next = reviewBy(x);
      const ended = ["Closed by provider", "Deadline passed", "Event started"].includes(status);
      const urgent = days(today, x.deadline || x.event) <= 14 && status !== "Confirmed open";
      const priority = ended ? 3 : next <= today || urgent ? 0 : days(today, next) <= 14 ? 1 : 2;
      const action = ended
        ? "Archive or add next cycle"
        : status === "Needs new evidence"
          ? "Replace expired evidence"
          : x.opens && x.opens <= today && x.opens > x.checked
            ? "Verify opening"
            : status === "Confirmed open"
              ? "Renew provider confirmation"
              : "Check provider status, rules and cost";
      return { x, status, next, priority, action };
    })
    .sort((a, b) => a.priority - b.priority || a.next.localeCompare(b.next) || a.x.id.localeCompare(b.x.id));
}
