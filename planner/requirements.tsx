import { GRADES } from "../src/lib/gpa/gpa";
import type { RecordBook, Subject } from "../src/lib/planner/model";
import { removeSubject, subjectProgress } from "../src/lib/planner/requirements";

type Props = { book: RecordBook; edit: (part: Partial<RecordBook>) => void };
const show = (value: number | null) => value ?? "Unknown";

export function Requirements({ book, edit }: Props) {
  const plan = book.requirements;
  const subjects = plan?.subjects ?? [];
  const { rows, unassigned } = subjectProgress(book);
  function change(id: number, part: Partial<Subject>) {
    if (plan)
      edit({ requirements: { ...plan, subjects: subjects.map((x) => (x.id === id ? { ...x, ...part } : x)) } });
  }
  function add() {
    let id = 1;
    while (subjects.some((x) => x.id === id)) id++;
    edit({
      requirements: {
        source: plan?.source ?? "",
        subjects: [...subjects, { id, name: "", credits: null, minimum: null }],
      },
    });
    requestAnimationFrame(() => document.getElementById(plan ? "subject" + id : "school-source")?.focus());
  }
  return (
    <section className="sheet" aria-labelledby="subject-heading">
      <h2 id="subject-heading">Graduation by subject</h2>
      <p>Optional. Enter your school’s credit rules and assign classes to see what’s still missing.</p>
      {plan && (
        <>
          <label>
            School source name or URL
            <input
              id="school-source"
              required
              maxLength={500}
              pattern=".*\S.*"
              value={plan.source}
              onChange={(e) => edit({ requirements: { ...plan, source: e.target.value } })}
            />
          </label>
          <p className="note">
            You supply these rules. Stepwell stores the source locally and never opens the link. Use a public
            handbook or policy name. Leave unknown credits blank and choose a minimum grade to count classes.
          </p>
          {rows.map(({ subject: x, completed, projected, remaining, duplicate }, i) => (
            <fieldset key={x.id} className="history stack">
              <legend>Subject {i + 1}</legend>
              <label>
                Subject name
                <input
                  id={"subject" + x.id}
                  required
                  maxLength={60}
                  pattern=".*\S.*"
                  value={x.name}
                  onChange={(e) => change(x.id, { name: e.target.value })}
                />
              </label>
              <div className="pair">
                <label>
                  Required credits
                  <input
                    type="number"
                    min="0"
                    max="500"
                    step="0.01"
                    placeholder="Unknown"
                    value={x.credits ?? ""}
                    onChange={(e) =>
                      change(x.id, { credits: e.target.value === "" ? null : e.target.valueAsNumber })
                    }
                  />
                </label>
                <label>
                  Minimum grade
                  <select
                    value={x.minimum ?? ""}
                    onChange={(e) => change(x.id, { minimum: (e.target.value || null) as Subject["minimum"] })}
                  >
                    <option value="">Unknown</option>
                    {GRADES.slice(1).map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="callout" aria-live="polite">
                <b>{x.name.trim() || "Subject"} credits</b>
                <div>
                  Completed {show(completed)} · Projected {show(projected)}
                </div>
                <div>Still needed after plan {show(remaining)}</div>
                {duplicate && (
                  <p className="warning">
                    Two assigned classes share a title, year and term. Distinguish the titles or unassign the
                    duplicate.
                  </p>
                )}
              </div>
              <div>
                <button
                  type="button"
                  className="plain warning"
                  aria-label={"Remove subject " + (x.name || i + 1)}
                  onClick={() => edit(removeSubject(book, x.id))}
                >
                  Remove subject
                </button>
              </div>
            </fieldset>
          ))}
        </>
      )}
      <button type="button" className="outline" disabled={subjects.length >= 30} onClick={add}>
        Add subject requirement
      </button>
      {plan && (
        <>
          <h3>Assign classes</h3>
          <p>
            Each class counts toward one subject. Projected credits include completed credits and estimates that
            meet your minimum grade.
          </p>
          <p className="note">
            {unassigned} unassigned. Only assigned classes count here. Check repeats, exceptions and graduation
            eligibility with your school.
          </p>
          {!book.courses.length && <p>Add a class below to assign it here.</p>}
          <div className="pair">
            {book.courses.map((c, i) => (
              <label key={i}>
                {c.name || "New class"}
                <span className="note">
                  {" "}
                  / Grade {c.year}, {c.term} / {c.grade ?? "Planned " + c.estimate}
                </span>
                <select
                  aria-label={"Subject for " + (c.name || "new class") + " / Grade " + c.year + ", " + c.term}
                  value={c.subjectId ?? ""}
                  onChange={(e) =>
                    edit({
                      courses: book.courses.map((item, j) =>
                        i === j ? { ...item, subjectId: Number(e.target.value) || undefined } : item,
                      ),
                    })
                  }
                >
                  <option value="">Unassigned</option>
                  {subjects.map((s, index) => (
                    <option key={s.id} value={s.id}>
                      {s.name.trim() || "Subject " + (index + 1)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <p className="note">
            Use Save academics below to keep these changes. Removing a subject clears its assignments and keeps the
            classes.
          </p>
        </>
      )}
    </section>
  );
}
