import { parse } from "csv-parse/browser/esm/sync";
import { z } from "zod";
import csv from "../../../data/discovery/cycles.csv?raw";
import { fields } from "./model";
import { days } from "./matches";

const sources: Record<string, string> = {
  cs: "https://github.com/anudabke/girls-in-cs-website/blob/efa267df31092538c39c797e2c37be841e32d940/docs/assets/data/opportunities.json",
  ny: "https://github.com/sebastian-orozco/nyc-student-opportunities/blob/f77316fcbaefd0f8a3d0ad61d66ee95888573fa0/README.md",
  research:
    "https://github.com/1998x-stack/High-School-Research-Programs/blob/731220cfd912e07c135c5b68adf6622c33d65685/data/global-2026-2027.json",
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
    source: z.enum(["cs", "ny", "research", "cs+research", "cs+ny", "cocoa", "provider"]),
    sourceDate: z.iso.date(),
    checked: z.iso.date(),
    opens: date,
    deadline: date,
    event: date,
    fee: text,
    cost: text,
    status: z.enum(["Reported", "Signup advertised", "Confirmed open", "Closed"]),
  })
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
    (x) => x.status !== "Signup advertised" || x.source === "cocoa" || x.source === "provider",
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
  if (x.event && x.event <= today && !x.deadline) return "Event started";
  if (age < 0 || age > 90 || days(x.sourceDate, today) > 120) return "Needs new evidence";
  if (x.opens > today) return "Upcoming";
  if (x.status === "Confirmed open" && age <= 7) return "Confirmed open";
  if (x.status === "Signup advertised" && age <= 30) return "Signup advertised";
  return "Check availability";
}
export const inCycle = (x: Cycle, day: string) =>
  ["Signup advertised", "Check availability", "Confirmed open"].includes(cycleStatus(x, day));
export const programTypes = new Set(["Research", "Internship", "Program", "Workshop"]);
export function datedRows(today: string) {
  return cycles
    .filter((x) => inCycle(x, today))
    .sort((a, b) => (a.deadline || a.event).localeCompare(b.deadline || b.event));
}
