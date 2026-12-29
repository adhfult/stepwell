import { gpa, highest, needed } from "../gpa/gpa";
import type { ClassRow, RecordBook } from "./model";
const empty = { weighted: null, unweighted: null, credits: 0 };
const credits = (rows: { credits: number }[]) => rows.reduce((n, c) => n + c.credits, 0);
export function calculate(book: RecordBook) {
  const { courses, weights, scale, target } = book;
  const history = book.history ?? [];
  const earlier = credits(history);
  // Convert each reported average back to grade points before combining terms.
  const prior = (scale: RecordBook["scale"]) =>
    earlier ? history.reduce((sum, t) => sum + t.credits * (t[scale] ?? t.unweighted), 0) / earlier : null;
  const start = { credits: earlier, unweighted: prior("unweighted"), weighted: prior("weighted") };
  const graded = courses.filter((c) => c.grade !== null);
  const future = courses.filter((c) => c.grade === null);
  const unweighted = gpa(graded, weights, start, "unweighted");
  const weighted = gpa(graded, weights, start, "weighted");
  const current = scale === "weighted" ? weighted : unweighted;
  const best = highest(courses, weights, start, scale);
  const result = needed(courses, weights, start, scale, target);
  const required = future.length
    ? Math.max(
        0,
        Math.ceil(
          ((target * (earlier + credits(courses)) - (current ?? 0) * (earlier + credits(graded))) /
            credits(future)) *
            100 -
            1e-8,
        ) / 100,
      )
    : null;
  const projected = courses.map((c) => ({ ...c, grade: c.grade ?? c.estimate }));
  const average = (rows: ClassRow[]) => gpa(rows, weights, start, scale);
  const periods = [...new Set(courses.map(period))]
    .sort((a, b) => a - b)
    .map((id) => {
      const term = courses.filter((c) => period(c) === id);
      const label = `Grade ${term[0].year}, ${term[0].term}`;
      return {
        label,
        termGpa: gpa(term, weights, empty, scale),
        cumulative: average(graded.filter((c) => period(c) <= id)),
        gpa: average(projected.filter((c) => period(c) <= id)),
        estimated: future.some((c) => period(c) <= id),
        load: term.filter((c) => !c.grade).reduce((n, c) => n + c.credits * (c.type === "regular" ? 2 : 4), 0),
      };
    });
  return {
    unweighted,
    weighted,
    current,
    best,
    result,
    required,
    projected: average(projected),
    periods,
    planned: credits(future),
    graded: earlier + credits(graded),
    earned: history.reduce((n, row) => n + (row.earned ?? 0), 0) + credits(graded.filter((c) => c.grade !== "F")),
  };
}
function period(c: ClassRow) {
  return c.year * 3 + ["Fall", "Spring", "Summer"].indexOf(c.term);
}
export const fmt = (n: number | null) => (n === null ? "No grades" : n.toFixed(2));
export function goalText(b: RecordBook) {
  const { result, required } = calculate(b);
  if (!result) return "Add planned classes to solve for your target.";
  if (result.kind === "unreachable")
    return `Your goal is out of reach with these credits. Straight A grades give you ${fmt(result.best)}. Try more credits or revise the target.`;
  return `You need a ${fmt(required)} ${b.scale} average on planned credits. ${result.kind === "any" ? "Any passing grades work." : "Aim for " + result.grade + " or higher in each class."}`;
}
