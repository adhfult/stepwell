import { directions } from "./directions";
import { plans, strengths, experiences, values } from "./aspirations";
import { z } from "zod";
import { COURSE_TYPES, DEFAULT_WEIGHTS, GRADES } from "../gpa/gpa";

export const fields = [
  "Data & analytics",
  "Business",
  "Engineering",
  "Health",
  "Design",
  "Skilled trades",
  ...directions.map((d) => d.field),
] as const;
export type Field = (typeof fields)[number];
export const routes = ["Undecided", "Bachelor’s", "Associate", "Certificate", "Apprenticeship"] as const;
export const states =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(
    " ",
  );
export const constraints = ["Lower costs", "Stay in state", "Remote study", "Flexible hours"] as const;
export const schools = ["Skip", "Public", "Private", "Home school", "Other"] as const;
export const levels = { regular: "Regular", honors: "Honors", ap: "AP", ib: "IB", dual: "Dual enrollment" };
export const terms = ["Fall", "Spring", "Summer"] as const;
export const grades = [9, 10, 11, 12];
const weight = z.number().min(0).max(2);
const subjectId = z.number().int().min(1).max(30);
const subject = z.object({
  id: subjectId,
  name: z.string().trim().min(1).max(60),
  credits: z.number().min(0).max(500).multipleOf(0.01).nullable(),
  minimum: z.enum(GRADES).exclude(["F"]).nullable(),
});
export type Subject = z.infer<typeof subject>;
const requirements = z
  .object({
    source: z.string().trim().min(1).max(500),
    subjects: z.array(subject).min(1).max(30),
  })
  .refine(
    ({ subjects }) =>
      new Set(subjects.map((x) => x.id)).size === subjects.length &&
      new Set(subjects.map((x) => x.name.toLowerCase().replace(/\s+/g, " "))).size === subjects.length,
    { message: "Use a different name for each subject." },
  );
const course = z.object({
  name: z.string().trim().min(1).max(60),
  grade: z.enum(GRADES).nullable(),
  type: z.enum(COURSE_TYPES),
  credits: z.number().min(0.01).max(30),
  year: z.number().int().min(7).max(12),
  term: z.enum(terms),
  estimate: z.enum(GRADES),
  // A row has room for one subject only. Old transcripts start unassigned.
  subjectId: subjectId.optional(),
});
export type ClassRow = z.infer<typeof course>;
const summary = z
  .object({
    label: z.string().trim().min(1).max(60),
    credits: z.number().min(0.01).max(500),
    unweighted: z.number().min(0).max(4),
    weighted: z.number().min(0).max(6).optional(),
    earned: z.number().min(0).max(500).optional(),
  })
  .refine((row) => row.earned === undefined || row.earned <= row.credits, {
    message: "Earned credits cannot exceed GPA credits in this summary.",
  });
export type GradeSummary = z.infer<typeof summary>;
export const academics = z
  .object({
    history: z.array(summary).max(30).optional(),
    courses: z.array(course).max(100),
    requirements: requirements.optional(),
    weights: z.object({ honors: weight, ap: weight, ib: weight, dual: weight }),
    target: z.number().min(0).max(6),
    scale: z.enum(["weighted", "unweighted"]),
    required: z.number().min(0).max(500),
    weeklyLimit: z.number().min(0).max(100),
  })
  .refine(
    (d) =>
      d.courses.every(
        (c) => c.subjectId === undefined || d.requirements?.subjects.some((x) => x.id === c.subjectId),
      ),
    {
      message: "Check the subject assigned to each class.",
    },
  )
  .refine((d) => d.scale === "weighted" || d.target <= 4, {
    message: "Use a target of 4 or lower on the unweighted scale.",
  });
export type RecordBook = z.infer<typeof academics>;
const picks = <T extends readonly string[]>(options: T) =>
  z
    .array(z.enum(options))
    .max(options.length)
    .refine((items) => new Set(items).size === items.length)
    .default([]);
export const ageRanges = ["Skip", "Under 15", "15", "16–17", "18+"] as const;
export const profile = z
  .object({
    name: z.string().trim().max(28),
    grade: z.number().int().min(9).max(12),
    year: z.number().int().min(2026).max(2100),
    state: z.enum(["", ...states]),
    school: z.enum(schools),
    route: z.enum(routes),
    interests: picks(fields),
    focus: z.enum(fields).optional(),
    limits: z.array(z.enum(constraints)).max(constraints.length),
    budget: z.number().int().min(0).max(1000000).optional(),
    minutes: z.number().int().min(5).max(180),
    goal: z.string().trim().max(120).default(""),
    nextStep: z.string().trim().max(90).default(""),
    plan: z.enum(plans).default("Still exploring"),
    values: picks(values),
    experiences: picks(experiences),
    strengths: picks(strengths),
    strength: z.enum(["Unsure", ...strengths]).optional(),
    age: z.enum(ageRanges),
  })
  .transform(({ strength, ...p }) => ({
    ...p,
    focus: p.focus && p.interests.includes(p.focus) ? p.focus : undefined,
    // Read older single-strength plans without changing quiz answers or bookmarks.
    strengths: !p.strengths.length && strength && strength !== "Unsure" ? [strength] : p.strengths,
  }));
export type Profile = z.infer<typeof profile>;
export const outcome = z.enum(["done", "later", "dismiss", "swap"]);
export type Outcome = z.infer<typeof outcome>;
export const student = z.object({
  profile,
  book: academics,
  answers: z
    .array(
      z
        .number()
        .int()
        .min(-1)
        .max(fields.length - 1),
    )
    .max(8),
  saved: z.array(z.string().max(160)).max(750),
  sourceChecks: z
    .record(
      z.string().max(160),
      z.object({
        day: z.iso.date(),
        outcome: z.enum(["Same details", "Changed or unavailable"]),
        version: z.iso.date(),
        milestone: z.string().max(512),
      }),
    )
    .optional(),
  events: z.array(z.object({ id: z.string().max(160), day: z.iso.date(), result: outcome })).max(500),
  prices: z
    .record(z.string().max(100), z.object({ amount: z.number().min(0).max(1000000), day: z.iso.date() }))
    .default({}),
  demo: z.boolean(),
});
export type Student = z.infer<typeof student>;
export function blank(now = new Date()): Student {
  return {
    profile: {
      name: "",
      grade: 11,
      year: now.getFullYear() + (now.getMonth() >= 6 ? 2 : 1),
      state: "",
      school: "Skip",
      route: "Undecided",
      interests: [],
      focus: undefined,
      limits: [],
      minutes: 45,
      goal: "",
      nextStep: "",
      plan: "Still exploring",
      values: [],
      strengths: [],
      experiences: [],
      age: "Skip",
    },
    book: { courses: [], weights: DEFAULT_WEIGHTS, target: 3.5, scale: "unweighted", required: 0, weeklyLimit: 0 },
    answers: [],
    events: [],
    saved: [],
    prices: {},
    demo: false,
  };
}
function example(
  profile: Partial<Profile>,
  answers: number[],
  rows: [string, ClassRow["grade"], ClassRow["type"]][],
): Student {
  const s = blank();
  Object.assign(s.profile, profile);
  s.demo = true;
  s.answers = answers;
  s.book.target = 3.6;
  s.book.required = 24;
  s.book.weeklyLimit = 10;
  s.book.courses = rows.map(([name, grade, type], i) => ({
    name,
    grade,
    type,
    credits: 1,
    year: s.profile.grade - (grade ? 1 : 0),
    term: grade ? (i < 3 ? "Fall" : "Spring") : "Spring",
    estimate: i === 8 ? "B" : "A",
  }));
  return student.parse(s);
}
export const samples = [
  example(
    {
      name: "Jordan",
      grade: 11,
      year: 2028,
      state: "IL",
      school: "Public",
      age: "16–17",
      strengths: ["Math", "Organization"],
      plan: "Start a business",
      goal: "Build an affordable way for local shops to track inventory.",
      values: ["Discovery"],
      experiences: ["Internship", "Competition"],
      route: "Bachelor’s",
      interests: ["Data & analytics", "Business", "Engineering"],
      limits: ["Lower costs"],
      minutes: 60,
    },
    [0, 1, 2, 0, 0, 1, 0, 0],
    [
      ["Algebra II", "A", "honors"],
      ["Biology", "B", "ap"],
      ["English", "B", "regular"],
      ["Economics", "A", "regular"],
      ["Computer science", "A", "ap"],
      ["US history", "B", "regular"],
      ["Statistics", null, "ap"],
      ["English III", null, "regular"],
      ["Chemistry", null, "honors"],
    ],
  ),
  example(
    {
      name: "Riley",
      grade: 10,
      year: 2029,
      state: "OH",
      age: "15",
      route: "Apprenticeship",
      strengths: ["Making things"],
      plan: "Train in a trade",
      goal: "Earn while I learn to repair electrical systems.",
      interests: ["Skilled trades", "Engineering"],
      limits: ["Stay in state", "Flexible hours"],
      minutes: 20,
    },
    [5, 2, 5, 5, 5, 5, 2, 5],
    [
      ["Woodworking", "A", "regular"],
      ["Math", "B+", "regular"],
      ["Physics", null, "regular"],
    ],
  ),
  example(
    {
      name: "Alex",
      grade: 12,
      year: 2027,
      state: "IL",
      age: "18+",
      strengths: ["Science"],
      plan: "Go to college",
      goal: "Help patients understand their care.",
      route: "Associate",
      interests: ["Health", "Design"],
      limits: ["Remote study", "Lower costs"],
      minutes: 30,
    },
    [3, 4, 3, 3, 3, 4, 3, 3],
    [
      ["English", "A", "dual"],
      ["Chemistry", "C+", "ib"],
      ["Anatomy", null, "honors"],
    ],
  ),
];
