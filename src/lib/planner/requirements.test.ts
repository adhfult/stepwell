import { describe, expect, it } from "vitest";
import { academics, samples, student, type RecordBook } from "./model";
import { removeSubject, subjectProgress } from "./requirements";

function example(): RecordBook {
  const { book } = samples[0];
  return {
    ...book,
    courses: book.courses.map((c) => (["Algebra II", "Statistics"].includes(c.name) ? { ...c, subjectId: 1 } : c)),
    requirements: {
      source: "District handbook",
      subjects: [
        { id: 1, name: "Math", credits: 3, minimum: "C" },
        { id: 2, name: "Science", credits: null, minimum: null },
      ],
    },
  };
}

describe("student-entered graduation requirements", () => {
  it("preserves earlier saves and round-trips sources, assignments and unknown requirements", () => {
    for (const s of samples) expect(student.parse(JSON.parse(JSON.stringify(s)))).toEqual(s);
    const book = example();
    expect(academics.parse(JSON.parse(JSON.stringify(book)))).toEqual(book);
    expect(subjectProgress(samples[0].book).rows).toEqual([]);
  });
  it("counts a course once and only uses estimates for planned classes", () => {
    const book = example();
    const { rows, unassigned } = subjectProgress(book);
    expect(unassigned).toBe(7);
    expect(rows[0]).toMatchObject({ completed: 1, projected: 2, remaining: 1 });
    expect(rows[1]).toMatchObject({ completed: null, projected: null, remaining: null });
    book.courses[6].grade = "C";
    expect(subjectProgress(book).rows[0]).toMatchObject({ completed: 2, projected: 2, remaining: 1 });
    book.courses[6].grade = "C-";
    expect(subjectProgress(book).rows[0].completed).toBe(1);
  });
  it("ignores failed finals and failing projections and does not infer missing targets", () => {
    const book = example();
    book.courses[0].grade = "F";
    book.courses[6].estimate = "D";
    book.requirements!.subjects[0].credits = null;
    expect(subjectProgress(book).rows[0]).toMatchObject({ completed: 0, projected: 0, remaining: null });
  });
  it("works in hundredths and floors the gap at zero", () => {
    const book = example();
    book.courses[0].credits = 0.1;
    book.courses[6].credits = 0.2;
    book.requirements!.subjects[0].credits = 0.25;
    expect(subjectProgress(book).rows[0]).toMatchObject({ completed: 0.1, projected: 0.3, remaining: 0 });
  });
  it("withholds credit totals for duplicate assigned rows in the same term", () => {
    const book = example();
    book.courses.push({ ...book.courses[0], name: "algebra   ii", subjectId: 2 });
    expect(subjectProgress(book).rows.every((r) => r.duplicate && r.projected === null)).toBe(true);
  });
  it("removes assignments without deleting courses or changing another subject", () => {
    const book = example();
    book.courses[1].subjectId = 2;
    const result = removeSubject(book, 1);
    expect(result.courses).toHaveLength(9);
    expect(result.courses[0].subjectId).toBeUndefined();
    expect(result.courses[1].subjectId).toBe(2);
    expect(academics.parse(removeSubject(result, 2)).requirements).toBeUndefined();
    expect(book.courses[0].subjectId).toBe(1);
  });
  it("rejects blank sources, duplicate subjects, broken references and invalid credit values", () => {
    const book = example();
    const plan = book.requirements!;
    for (const source of ["", "  "])
      expect(academics.safeParse({ ...book, requirements: { ...plan, source } }).success).toBe(false);
    for (const change of [{ name: " MATH " }, { id: 1 }, { credits: -1 }, { credits: 0.001 }, { minimum: "F" }]) {
      const subjects = [plan.subjects[0], { ...plan.subjects[1], ...change }];
      expect(academics.safeParse({ ...book, requirements: { ...plan, subjects } }).success).toBe(false);
    }
    expect(academics.safeParse({ ...book, requirements: undefined }).success).toBe(false);
  });
});
