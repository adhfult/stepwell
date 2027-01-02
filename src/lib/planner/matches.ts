import { currentFee, feeReview } from "../scholarships/reviews";
import { applicationFee } from "../scholarships/fee";
import { directions } from "./directions";
import { commitments } from "./commitments";
import { records, laterRecords, earlyGuidance, ruleFor, participationCovered } from "./catalog";
import { calculate } from "./academic";
import { fields, type Student } from "./model";
import { rank } from "./paths";

export function localDay(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}
// ISO calendar arithmetic is independent of DST. Only localDay reads the clock.
export const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86400000;
export const plus = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
export const monday = (day: string) => plus(day, -((new Date(day).getUTCDay() + 6) % 7));
export const label = (day: string) =>
  new Date(day).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

type Listing = (typeof records)[number];
export const funding = "Funding";
const extraDates: Record<string, { priority: string; final: string }> = {
  "ut-opportunity-scholarship": { priority: "2027-01-29", final: "2027-03-18" },
  "mo-access-missouri-grant": { priority: "2027-02-01", final: "2027-04-01" },
};
const priorityOnly = new Set([
  "fl-children-spouses-deceased-disabled-veterans",
  "mi-fostering-futures-scholarship",
  "or-tribal-student-grant",
]);
function timing(x: Listing, s: Student, today: string) {
  const age = days(x.checked_at, today);
  const archived = age > 365 || age < 0;
  const stale = age > 90 || age < 0;
  const raw = x.deadline;
  let date = raw.date;
  let priority = priorityOnly.has(x.id);
  let deadline =
    date ??
    (raw.month_day
      ? "Usually " + raw.month_day + " (month-day). Verify this cycle."
      : raw.kind === "rolling"
        ? "Rolling. Confirm availability."
        : "Unconfirmed");
  const dates = extraDates[x.id];
  let milestone: string | undefined;
  // A priority date passing is not proof that the provider has closed.
  if (dates && (raw.date === dates.priority || raw.date === dates.final)) {
    priority = today <= dates.priority;
    date = priority ? dates.priority : dates.final;
    deadline = `Priority ${dates.priority}. Final ${dates.final}.`;
    milestone = (priority ? "Priority date " : "Final deadline ") + date;
  } else if (priority) deadline = "Priority " + date + ". Check for later availability.";
  // The feed stores the first Army board only. Further rounds are in its
  // description. Never carry these dates into an updated cycle.
  if (
    x.id === "us-army-rotc-scholarship" &&
    date === "2026-10-12" &&
    x.description.includes("January 18, 2027 and March 8, 2027")
  ) {
    const rounds = [date, "2027-01-18", "2027-03-08"];
    date = rounds.find((value) => value >= today) ?? rounds[2];
    deadline = "Application rounds on " + rounds.join(", ") + ".";
    milestone = "Application round " + date;
  }
  if (x.id === "ok-oklahomas-promise" && s.profile.grade < 12) {
    date = undefined;
    deadline = "Senior deadline does not apply yet. Check the younger-student window.";
  }
  if (
    x.id === "ky-dual-credit-scholarship" &&
    s.profile.school === "Home school" &&
    "rules" in x &&
    raw.kind === "unknown" &&
    x.rules.other?.includes("Oct 1, 2026 (fall) or March 1, 2027 (spring)")
  ) {
    // Keep the last date after spring so the normal expiry check closes this cycle.
    const fall = today <= "2026-10-01";
    date = fall ? "2026-10-01" : "2027-03-01";
    deadline = date + " for " + (fall ? "fall" : "spring") + " home-school applications";
  }
  if (x.id === "ok-oklahomas-promise" && date) deadline += " for seniors. Confirm the cutoff before December 31.";
  if (x.id === "ky-governors-scholars-program")
    deadline += " (state cutoff). Ask your school about its earlier deadline.";
  if (x.id === "al-alabama-student-grant-program") deadline += " (spring term)";
  if (archived) {
    date = undefined;
    deadline = "Record too old or undated. Check the sponsor.";
  }
  const passed = !!date && today > date;
  return {
    deadline,
    date: passed ? undefined : date,
    milestone: date && !passed ? (milestone ?? deadline) : undefined,
    stale,
    archived,
    expired: passed && !priority,
    priorityPassed: passed && priority,
  };
}

const topics = [
  /\b(data|statistics|math|mathematics|analytics|stem|computing)\b/i,
  /\b(business|entrepreneurship|management|accounting|finance)\b/i,
  /\b(stem|engineering|engineers|technology|tech|computer|coding|robotics|software|semiconductor|aerospace)\b/i,
  /\b(health|healthcare|medical|medicine|nursing|biomedical|biology)\b/i,
  /\b(arts|music|design|theater|theatre|film|writing)\b/i,
  /\b(trades|construction|welding|technical education|manufacturing|mechanics|apprenticeship)\b/i,
];
const subjectCodes = [["11", "27"], ["52"], ["11", "14", "15"], ["26", "51"], ["50"], ["46", "47", "48", "49"]];
const all = [...records, ...laterRecords].map((x) => {
  const rule = ruleFor(x.id);
  const evidence = "rules" in x ? x.rules.other : x.who_text;
  const subjects =
    rule.areas ??
    topics.flatMap((pattern, i) =>
      pattern.test(x.title + " " + evidence) ||
      ("rules" in x && x.rules.fields.some((code) => subjectCodes[i].includes(code)))
        ? [i]
        : [],
    );
  const additional = directions.filter(
    (d) =>
      d.topics.test(x.title + " " + evidence) ||
      ("rules" in x && d.codes.some((code) => x.rules.fields.includes(code))),
  );
  return {
    x,
    rule,
    subjects: [...subjects, ...additional.map((d) => fields.indexOf(d.field))],
    laterStage: !x.stages.includes("high_school"),
  };
});
export function matches(s: Student, today: string, includeLater = false) {
  const p = s.profile,
    marks = calculate(s.book),
    paths = rank(s);
  return all
    .filter(({ laterStage }) => includeLater || !laterStage)
    .map(({ x, rule, subjects, laterStage }) => {
      const award = "rules" in x;
      const cents = award ? currentFee(x.id, x.application_fee_cents) : rule.noApplicationFee ? 0 : null;
      const fee = applicationFee(cents);
      const states = award ? (x.rules.state ? [x.rules.state] : []) : x.states;
      const remote = !award && x.remote && x.id !== "us-aeop-gems";
      const local = states.includes(p.state);
      const nationallyAvailable = !states.length;
      const time = timing(x, s, today);
      const fit: string[] = [],
        missing: string[] = [],
        conflicts: string[] = [],
        later: string[] = [];
      const guidance = earlyGuidance(x.id, p);
      if (guidance.note) missing.push(guidance.note);
      if (guidance.conflict) conflicts.push(guidance.conflict);
      if (guidance.deadline && !time.archived && !x.deadline.date) time.deadline = guidance.deadline;
      const stages = x.stages.map((stage) =>
        stage === "college"
          ? "College"
          : stage === "graduate"
            ? "Graduate school"
            : stage === "adult"
              ? "Adult learner"
              : stage === "middle_school"
                ? "Middle school"
                : "High school",
      );
      if (laterStage)
        later.push("For later study only. Check your status and GPA when you reach the required stage");
      const relevance = paths.find((path) => path.score && subjects.includes(fields.indexOf(path.field)));
      if (relevance) fit.push("Related to " + relevance.name.toLowerCase());
      if (local) fit.push("Listed in " + p.state);
      if (!nationallyAvailable && !local) {
        if (!p.state) missing.push("Home state or travel location");
        else if (award) conflicts.push("Check " + states.join("/") + " residency rules");
        else missing.push("Confirm location and travel rules");
      }
      if (rule.note) missing.push(rule.note);
      if (
        x.id.includes("rotc-") ||
        x.id === "us-dod-smart-scholarship" ||
        x.id === "us-nih-undergraduate-scholarship"
      )
        missing.push("Required work or service after graduation");
      if (rule.year && !rule.year.includes(p.year)) conflicts.push("Graduating class outside this cycle");
      if (rule.min && p.grade < rule.min) later.push("Revisit in grade " + rule.min);
      if (rule.max && p.grade > rule.max) conflicts.push("Past the listed grade range");
      // General postsecondary aid is useful to younger students as a planning lead.
      // Preserve the distinction between this heuristic and an explicit grade rule.
      if (award && !laterStage && !rule.min && p.grade < 12)
        later.push("Plan for college entry. Check for early steps now");
      if (rule.age) {
        const upper = { Skip: 99, "Under 15": 14, "15": 15, "16–17": 17, "18+": 99 }[p.age];
        if (upper < rule.age) later.push("Check whether you will be " + rule.age + " by the cutoff");
        else missing.push("Exact age at cutoff");
      }
      if (p.age === "18+" && x.id === "wa-legislative-page-program") conflicts.push("Must be under 17");
      if (x.id === "ri-prepareri-internship" && p.school === "Private")
        conflicts.push("Check eligible school types");
      if (x.id === "la-tops-tech-early-start" && ["Home school", "Private"].includes(p.school))
        conflicts.push("Public school required");
      const minimum = award ? x.rules.min_gpa : rule.threshold;
      if (minimum && !laterStage) {
        const scale = rule.scale;
        if (!scale) missing.push("Check which grades and GPA scale count toward " + minimum.toFixed(2));
        else {
          const gpa = marks[scale];
          if (gpa === null) missing.push("Transcript GPA");
          else if (gpa + 1e-9 < minimum) conflicts.push("Below recorded " + scale + " GPA minimum");
          else fit.push("Entered " + scale + " GPA reaches " + minimum.toFixed(2));
        }
      }
      if (award) {
        if (p.limits.includes("Lower costs")) fit.push("Potential help with costs");
        if (x.rules.fields.length) missing.push("Eligible major");
        if (x.rules.needs_fafsa) missing.push("Financial aid forms and timing");
        if (x.rules.military_family) missing.push("Qualifying family service");
        if (x.rules.first_generation) missing.push("First-generation criteria");
        if (x.rules.citizenship) missing.push("Citizenship or residency rules");
      } else {
        if (remote) fit.push("Online access");
        else if (p.limits.includes("Remote study")) missing.push("In-person availability");
        if (p.limits.includes("Flexible hours")) missing.push("Weekly schedule");
      }
      const review = s.sourceChecks?.[x.id];
      // Personal notes never update the shared source or confirm eligibility.
      const currentCheck =
        review &&
        review.version === x.checked_at &&
        review.day <= today &&
        review.milestone === (time.milestone ?? time.deadline);
      const disputed = currentCheck && review?.outcome === "Changed or unavailable";
      const recentlyChecked = currentCheck && !disputed && days(review.day, today) <= 30;
      if (disputed) missing.unshift("You reported a change. Recheck the provider before relying on this record");
      const regionMismatch = !nationallyAvailable && !local;
      const status = time.archived
        ? "Archived"
        : disputed
          ? "You flagged a change"
          : time.expired
            ? "Closed"
            : time.priorityPassed
              ? "Priority date passed"
              : laterStage
                ? "After high school"
                : conflicts.length
                  ? "Outside criteria"
                  : regionMismatch
                    ? "Check location"
                    : later.length
                      ? "Future option"
                      : time.stale
                        ? "Recheck source"
                        : !time.date
                          ? "Deadline unconfirmed"
                          : "Needs confirmation";
      const active = !(
        disputed ||
        time.archived ||
        time.expired ||
        time.priorityPassed ||
        conflicts.length ||
        regionMismatch ||
        later.length
      );
      const score =
        (active ? 50 : time.expired ? -50 : 0) +
        (local ? 8 : 0) +
        (relevance ? 7 : 0) +
        fit.length * 2 -
        missing.length +
        (time.date ? Math.max(0, 10 - days(today, time.date) / 3) : 0) -
        (time.stale ? 2 : 0);
      const eligibility = award
        ? [
            x.rules.other,
            minimum ? "Recorded GPA threshold " + minimum.toFixed(2) + "." : "",
            x.rules.citizenship === "citizen"
              ? "Check U.S. citizenship requirement."
              : x.rules.citizenship
                ? "Check eligible citizenship or noncitizen status."
                : "",
            x.rules.needs_fafsa ? "Check FAFSA requirements." : "",
          ]
            .filter(Boolean)
            .join(" ")
        : x.who_text;
      const effort =
        rule.effort ??
        (award
          ? x.rules.needs_fafsa
            ? "Financial aid paperwork. Confirm extra steps."
            : "Confirm documents and time with sponsor"
          : "Confirm hours and dates with provider");
      return {
        id: x.id,
        topics: subjects.map((i) => fields[i]),
        laterStage,
        stages,
        commitment: commitments[x.id],
        review,
        disputed: !!disputed,
        recentlyChecked: !!recentlyChecked,
        typical: !time.archived && time.deadline.startsWith("Usually "),
        rolling: !time.archived && x.deadline.kind === "rolling",
        title: x.title,
        official: x.url,
        sponsor: x.sponsor,
        status,
        active,
        score,
        ...time,
        checked: x.checked_at,
        kind: award ? funding : "Experience",
        type: award
          ? "Scholarship or grant"
          : x.kind === "internship"
            ? "Internship"
            : x.kind === "research"
              ? "Research"
              : "Summer program",
        effort,
        states,
        remote,
        paid: !award && x.paid,
        needsFafsa: award && x.rules.needs_fafsa,
        benefit: award
          ? (x.award.text ?? "Amount unconfirmed")
          : (x.pay_text ?? (x.paid ? "Paid, confirm amount" : "Unpaid")),
        // Free attendance alone says nothing about the application fee.
        fee: !award && fee.kind === "unknown" ? "Unverified" : fee.text,
        feeKind: fee.kind,
        feeReview: award ? feeReview(x.id, cents) : undefined,
        freeParticipation: participationCovered(x),
        description: x.description,
        eligibility: eligibility || "Check all requirements with the provider",
        location: remote ? "Online" : states.join(", ") || (award ? "US" : "US sites, verify travel"),
        fit: fit.length
          ? fit
          : [
              laterStage
                ? "Check the required stage before planning for this option"
                : "Open the provider’s page to check the high school requirements",
            ],
        missing: [...conflicts, ...later, ...missing],
      };
    })
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}
export type Match = ReturnType<typeof matches>[number];
