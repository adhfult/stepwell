import { parse } from "csv-parse/browser/esm/sync";
import { z } from "zod";
import csv from "../../../data/discovery/cycles.csv?raw";
import { fields, states, type Student } from "./model";
import { days, plus } from "./matches";

export const sources: Record<string, string> = {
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
    source: z.enum([
      "cs",
      "ny",
      "research",
      "cs+research",
      "cs+ny",
      "cs+research+ny",
      "cocoa",
      "tiger",
      "provider",
    ]),
    sourceDate: z.iso.date(),
    checked: z.iso.date(),
    opens: date,
    deadline: date,
    event: date,
    fee: text,
    feeNote: z.string().trim().max(500).default(""),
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
    supportingUrls: z
      .string()
      .default("")
      .transform((value) => (value.trim() ? value.trim().split(/\s+/) : []))
      .pipe(z.array(secure).max(5)),
    costType: z.enum(["compensated", "covered", "charge", ""]).default(""),
    aidDate: date.default(""),
    earlyDate: date.default(""),
    earlyKind: z.string().trim().max(70).default(""),
    deadlineKind: z.string().trim().max(70).default(""),
    status: z.enum(["Reported", "Uncorroborated", "Signup advertised", "Confirmed open", "Closed", "Unavailable"]),
  })
  .refine(
    (x) =>
      !!x.earlyKind === !!x.earlyDate &&
      (!x.earlyDate || (x.earlyDate < x.deadline && x.earlyDate >= x.opens)) &&
      (!x.aidDate || (x.aidDate >= x.opens && x.aidDate > x.earlyDate && x.aidDate < x.deadline)) &&
      (!x.deadlineKind || !!x.deadline),
    "Earlier milestones need a label and must fall before the main deadline.",
  )
  .refine((x) => !x.localOnly || x.states.length > 0, "Local restrictions need a state.")
  .refine(
    (x) =>
      x.checked >= x.sourceDate &&
      (x.status === "Unavailable"
        ? x.source === "provider" && x.checked === x.sourceDate && !x.opens && !x.deadline && !x.event
        : !!x.deadline || !!x.event) &&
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
  const seasons = new Map<string, { start: string; end: string }[]>();
  return records.map((x) => {
    if (ids.has(x.id)) throw new Error("Duplicate cycle " + x.id);
    ids.add(x.id);
    // A provider can reuse a URL. Keep past bookmarks without listing the same window twice.
    if (x.status !== "Closed" && x.status !== "Unavailable") {
      const windows = seasons.get(x.url) ?? [];
      const end = x.deadline || x.event;
      const start = x.opens || (x.checked < end ? x.checked : end);
      if (windows.some((w) => start <= w.end && end >= w.start)) throw Error("Overlapping cycles for " + x.url);
      windows.push({ start, end });
      seasons.set(x.url, windows);
    }
    const evidence = x.source
      .split("+")
      .map((k) =>
        k === "provider" ? x.url : k === "cocoa" ? sources.cocoa + x.id.slice(6) + "/index.astro" : sources[k],
      );
    return { ...x, id: "cycle-" + x.id, evidence: [...new Set([...evidence, ...x.supportingUrls])] };
  });
}
export const cycles = readCycles(csv);
export type Cycle = (typeof cycles)[number];
export function cycleStatus(x: Cycle, today: string) {
  const age = days(x.checked, today);
  if (x.status === "Unavailable") return "Unavailable";
  if (x.status === "Closed") return "Closed by provider";
  if (x.deadline && x.deadline < today) return "Deadline passed";
  if (x.event && x.event <= today) return "Event started";
  if (age < 0 || age > 90 || days(x.sourceDate, today) > 120) return "Needs new evidence";
  if (x.status === "Uncorroborated") return "Date uncertain";
  if (x.opens > today) return "Upcoming";
  if (x.status === "Confirmed open" && age <= 7 && x.deadline > today) return "Confirmed open";
  if (x.status === "Signup advertised" && age <= 30 && days(x.sourceDate, today) <= 30) return "Signup advertised";
  return "Check availability";
}
// An early cutoff can pass while the regular application window remains relevant.
export function nextDate(x: Cycle, today: string) {
  if (x.status === "Unavailable") return { day: "", kind: "No verified deadline" };
  if (x.earlyDate && x.earlyDate >= today) return { day: x.earlyDate, kind: x.earlyKind };
  if (x.aidDate && x.aidDate >= today) return { day: x.aidDate, kind: "Financial aid" };
  return x.deadline
    ? { day: x.deadline, kind: x.deadlineKind || "Deadline" }
    : { day: x.event, kind: "Event starts" };
}
export function isCurrent(status: ReturnType<typeof cycleStatus>) {
  return ["Signup advertised", "Check availability", "Confirmed open", "Date uncertain"].includes(status);
}
export const inCycle = (x: Cycle, day: string) => isCurrent(cycleStatus(x, day));
export const programTypes = new Set(["Research", "Internship", "Program", "Workshop"]);
export function datedRows(today: string, student?: Student) {
  return cycles
    .filter((x) => inCycle(x, today) && (!student || !cycleReview(x, student, today).disputed))
    .sort((a, b) => nextDate(a, today).day.localeCompare(nextDate(b, today).day));
}

// A personal review is scoped to a particular source version and application window.
export function cycleReview(x: Cycle, s: Student, today: string) {
  const milestone = [
    x.opens,
    x.deadline,
    x.event,
    x.sourceDate,
    x.status,
    ...(x.aidDate ? [x.aidDate] : []),
    ...(x.earlyDate ? [x.earlyDate, x.earlyKind] : []),
    ...(x.deadlineKind ? [x.deadlineKind] : []),
  ].join("|");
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

export function reviewBy(x: Cycle, today = x.checked) {
  if (x.status === "Unavailable") return plus(x.checked, 30);
  // Review before a status change, opening, cutoff, or evidence expiry.
  return [
    plus(x.checked, x.status === "Confirmed open" ? 8 : x.status === "Signup advertised" ? 31 : 91),
    plus(x.sourceDate, x.status === "Signup advertised" ? 31 : 121),
    x.opens > x.checked ? x.opens : "",
    plus(nextDate(x, today).day, x.status === "Confirmed open" ? 0 : -14),
  ]
    .filter(Boolean)
    .sort()[0];
}

export function reviewQueue(rows: Cycle[], today: string) {
  return rows
    .map((x) => {
      const status = cycleStatus(x, today);
      const milestone = nextDate(x, today);
      const next = reviewBy(x, today);
      const ended = ["Closed by provider", "Deadline passed", "Event started"].includes(status);
      const priority = ended ? 3 : next <= today ? 0 : days(today, next) <= 14 ? 1 : 2;
      const action = ended
        ? "Archive or add next cycle"
        : status === "Unavailable"
          ? "Check for a new provider announcement"
          : status === "Needs new evidence"
            ? "Replace expired evidence"
            : x.opens && x.opens <= today && x.opens > x.checked
              ? "Verify opening"
              : status === "Confirmed open"
                ? "Renew provider confirmation"
                : status === "Date uncertain"
                  ? "Verify uncertain date and terms with provider"
                  : "Check provider status, rules and cost";
      return { x, status, next, priority, action, milestone };
    })
    .sort(
      (a, b) =>
        a.priority - b.priority ||
        (a.priority === 0 ? a.milestone.day.localeCompare(b.milestone.day) : a.next.localeCompare(b.next)) ||
        a.x.id.localeCompare(b.x.id),
    );
}
