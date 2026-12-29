import { type Cycle, isCurrent, nextDate, cycleReview, cycleStatus } from "./cycles";
import { type Student } from "./model";
import { rank } from "./paths";
import { days } from "./matches";

// Grade and local requirements are recorded separately from the location of a campus.
// Preferences change the order. Only known conflicts remove a lead from the shortlist.
export function cycleMatcher(s: Student, today: string) {
  const p = s.profile;
  const paths = rank(s).filter((x) => x.score > 0);
  return (x: Cycle) => {
    const status = cycleStatus(x, today);
    const review = cycleReview(x, s, today);
    const reasons: string[] = [];
    const conflicts: string[] = [];
    const notes: string[] = [];
    const home = !!p.state && x.states.includes(p.state);
    const next = nextDate(x, today);
    const near = next.day ? days(today, next.day) : Infinity;
    const free =
      ["No fee advertised", "No application fee", "No entry fee"].includes(x.fee) ||
      x.fee.startsWith("Directory lists free");
    let score = 0;
    if (x.localOnly && !p.state) notes.push("Confirm local eligibility");
    if (review.disputed) conflicts.push("You flagged a change");
    if (x.grades.length && !x.grades.includes(p.grade)) conflicts.push("Listed grades " + x.grades.join(", "));
    if (x.states.length && p.state && !home && x.localOnly)
      conflicts.push("Local rules in " + x.states.join(" or "));
    if (x.subject !== "General") {
      const path = paths.find((k) => k.field === x.subject);
      if (p.interests.includes(x.subject)) {
        reasons.push(x.subject + " interest");
        score += 6;
      } else if (path) {
        reasons.push("Related to " + path.name.toLowerCase());
        score += 4;
      }
    }
    if (home) {
      reasons.push("Listed in " + p.state);
      score += p.limits.includes("Stay in state") ? 7 : 4;
    } else if (x.format === "in-person" && x.states.length && p.state) {
      notes.push("Travel to " + x.states.join(" or "));
      if (p.limits.includes("Stay in state")) score -= 10;
    }
    if (x.format === "online") {
      reasons.push("Online format");
      score += p.limits.includes("Remote study") ? 7 : 1;
    } else if (p.limits.includes("Remote study") && (x.format === "in-person" || x.format === "hybrid")) {
      notes.push("Check attendance requirements");
      score -= 6;
    }
    if (p.limits.includes("Lower costs")) {
      // An application can be free even when participation costs money.
      if (x.costType === "compensated") {
        reasons.push("Pay or stipend listed");
        score += 3;
      } else if (x.costType === "charge") {
        notes.push("Costs listed");
        score -= 4;
      } else if (x.costType === "covered" || (x.type === "Competition" && free)) {
        reasons.push(x.costType === "covered" ? "Program fee covered" : "Free entry");
        score += 3;
      } else if (x.type === "Funding") {
        reasons.push("Funding option");
        score += 2;
      }
    }
    // A convenient date or a broad grade range is insufficient on its own.
    const personalSignal = score >= 3 || (x.type === "Funding" && p.limits.includes("Lower costs"));
    if (x.grades.includes(p.grade)) {
      reasons.push("Grade " + p.grade + " listed");
      score += 2;
    }
    if (!x.grades.length) notes.push("Confirm grade rules");
    if (status === "Confirmed open") score += 5;
    if (status === "Signup advertised") score += 2;
    if (status === "Date uncertain") {
      notes.push("Confirm the date before planning");
      score -= 10;
    } else if (near >= 0 && near <= 14) score += 2;
    const suggested =
      isCurrent(status) && x.status !== "Uncorroborated" && !conflicts.length && personalSignal && score >= 4;
    return { x, status, next, home, free, review, score, reasons, conflicts, notes, suggested } as const;
  };
}
export type CycleFit = ReturnType<ReturnType<typeof cycleMatcher>>;
export function byFit(a: CycleFit, b: CycleFit) {
  return (
    Number(!!a.conflicts.length) - Number(!!b.conflicts.length) ||
    b.score - a.score ||
    a.next.day.localeCompare(b.next.day)
  );
}
