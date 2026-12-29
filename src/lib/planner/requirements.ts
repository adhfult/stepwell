import { GRADES } from "../gpa/gpa";
import type { ClassRow, RecordBook } from "./model";

export function removeSubject(book: RecordBook, id: number): RecordBook {
  const plan = book.requirements;
  if (!plan) return book;
  const subjects = plan.subjects.filter((x) => x.id !== id);
  return {
    ...book,
    requirements: subjects.length ? { ...plan, subjects } : undefined,
    courses: book.courses.map((c) => (c.subjectId === id ? { ...c, subjectId: undefined } : c)),
  };
}

const classKey = (c: ClassRow) => [c.year, c.term, c.name.trim().toLowerCase().replace(/\s+/g, " ")].join("/");
const units = (n: number) => Math.round(n * 100);

// Evaluate assigned credit only. Never infer subject, repeating-course policy
// or a school's minimum grade from a title, weighted GPA or a missing field.
export function subjectProgress(book: RecordBook) {
  const assigned = book.courses.filter((c) => c.subjectId !== undefined);
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const c of assigned) {
    const key = classKey(c);
    if (seen.has(key)) repeated.add(key);
    seen.add(key);
  }
  const rows = (book.requirements?.subjects ?? []).map((subject) => {
    const courses = assigned.filter((c) => c.subjectId === subject.id);
    const duplicate = courses.some((c) => repeated.has(classKey(c)));
    const minimum = subject.minimum;
    const unknown =
      !minimum ||
      duplicate ||
      courses.some((c) => !c.name.trim() || !Number.isFinite(c.credits) || c.credits <= 0 || c.credits > 30);
    if (unknown) return { subject, duplicate, completed: null, projected: null, remaining: null };
    let completed = 0;
    let planned = 0;
    for (const c of courses) {
      if (GRADES.indexOf(c.grade ?? c.estimate) < GRADES.indexOf(minimum)) continue;
      if (c.grade === null) planned += units(c.credits);
      else completed += units(c.credits);
    }
    const projected = completed + planned;
    return {
      subject,
      duplicate,
      completed: completed / 100,
      projected: projected / 100,
      remaining:
        subject.credits === null ||
        !Number.isFinite(subject.credits) ||
        subject.credits < 0 ||
        subject.credits > 500
          ? null
          : Math.max(0, units(subject.credits) - projected) / 100,
    };
  });
  return { rows, unassigned: book.courses.length - assigned.length };
}
