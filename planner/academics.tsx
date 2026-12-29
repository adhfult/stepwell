import { useState } from "react";
import { GRADES, COURSE_TYPES, type Grade } from "../src/lib/gpa/gpa";
import { academics, levels, terms, type ClassRow, type RecordBook } from "../src/lib/planner/model";
import { calculate, goalText, fmt } from "../src/lib/planner/academic";
import { Title, type Props } from "./ui";
import { Cumulative } from "./cumulative";
import { Requirements } from "./requirements";

const letters = [...GRADES].reverse();
const number = (n: number) => (Number.isFinite(n) ? n : "");
function Forecast({ book }: { book: RecordBook }) {
  const a = calculate(book);
  const workload = a.periods.some((x) => book.weeklyLimit && x.load > book.weeklyLimit);
  return (
    <section className="sheet forecast">
      <h2>Your forecast</h2>
      <div aria-live="polite">
        <dl className="figures">
          <dt>Current {book.scale}</dt>
          <dd>{fmt(a.current)}</dd>
          <dt>Projected {book.scale}</dt>
          <dd>{a.planned ? fmt(a.projected) : "No plan"}</dd>
        </dl>
        <p className={a.result?.kind === "unreachable" ? "warning" : "callout"}>{goalText(book)}</p>
      </div>
      {a.planned > 0 && (
        <>
          <h3>What if every grade were…</h3>
          <dl>
            {(["A", "B", "C"] as Grade[]).map((g) => (
              <div className="between" key={g}>
                <dt>All {g} grades</dt>
                <dd>
                  {fmt(
                    calculate({ ...book, courses: book.courses.map((c) => ({ ...c, estimate: g })) }).projected,
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <h3>Graduation credits</h3>
      <p>
        {+a.earned.toFixed(2)} earned, {+a.planned.toFixed(2)} planned.{" "}
        {book.required
          ? `${+Math.max(0, book.required - a.earned).toFixed(2)} still needed toward ${book.required}.`
          : "Set a credit goal in school rules."}
      </p>
      <p className="note">
        This overall estimate uses D− or above. Your separate subject plan uses the minimum grades you enter.
      </p>
      {a.periods.length > 0 && (
        <>
          <h3>Term results · {book.scale}</h3>
          {a.periods.map((t) => (
            <div className="term" key={t.label}>
              <b>{t.label}</b>
              <div className="between">
                Term GPA <b>{fmt(t.termGpa)}</b>
              </div>
              <div className="between">
                Cumulative <b>{fmt(t.cumulative)}</b>
              </div>
              {t.estimated && (
                <div className="between">
                  Projected
                  <b>{fmt(t.gpa)}</b>
                </div>
              )}
              <meter aria-label={t.label} min="0" max={book.scale === "weighted" ? 6 : 4} value={t.gpa ?? 0} />
              {!!t.load && <div className="note">About {+t.load.toFixed(2)} study hours per week</div>}
            </div>
          ))}
          <p className="note">
            Bars include estimates. Plan on roughly 2 hours per regular credit per week and 4 for advanced work.
            Adjust for your school.
          </p>
        </>
      )}
      {workload && (
        <p className="warning">Your planned load exceeds your weekly study limit in at least one term.</p>
      )}
    </section>
  );
}
export function Academics({ s, update }: Props) {
  const [book, set] = useState(s.book);
  const [message, notify] = useState("");
  const valid = academics.safeParse(book);
  const error = valid.success
    ? ""
    : valid.error.issues.some((issue) => issue.path[0] === "history")
      ? "Enter a period, 0.01–500 GPA credits and a 0–4 unweighted GPA. Weighted GPA can be 0–6. Earned credits cannot exceed GPA credits."
      : book.target > (book.scale === "weighted" ? 6 : 4)
        ? "Lower the target for the selected scale."
        : valid.error.issues.some((issue) => issue.path[0] === "requirements")
          ? "Add the school source and unique subject names. Check credit amounts."
          : "Complete the class names and check the numeric limits.";
  function edit(part: Partial<RecordBook>) {
    set({ ...book, ...part });
    notify("Unsaved changes");
  }
  function replace(i: number, part: Partial<ClassRow>) {
    edit({ courses: book.courses.map((c, j) => (i === j ? { ...c, ...part } : c)) });
  }
  function add(planned: boolean) {
    edit({
      courses: [
        ...book.courses,
        {
          name: "",
          term: planned ? "Spring" : "Fall",
          year: s.profile.grade,
          type: "regular",
          grade: planned ? null : "A",
          credits: 1,
          estimate: "A",
        },
      ],
    });
    requestAnimationFrame(() => {
      const input = document.getElementById("class" + book.courses.length);
      const row = input?.closest("details");
      if (row) row.open = true;
      input?.focus();
    });
  }
  function rows(planned: boolean) {
    return (
      <section id={planned ? "planned" : "transcript"} className="sheet">
        <h2>{planned ? "Planned classes" : "Transcript"}</h2>
        <p>
          {planned
            ? "Set an estimated grade to see how each choice affects your projection."
            : "Enter final grades and credit values. Include each course once."}
        </p>
        {book.courses.map(
          (c, i) =>
            planned === (c.grade === null) && (
              <details className="courseRow" key={i}>
                <summary>
                  <span>
                    {c.name || "New class"}
                    <small>
                      Grade {c.year} · {c.term} · {levels[c.type]}
                    </small>
                  </span>
                  <span>
                    {planned ? "Est. " : ""}
                    {c.grade ?? c.estimate}
                    <small>
                      {number(c.credits)} {c.credits === 1 ? "credit" : "credits"}
                    </small>
                  </span>
                </summary>
                <fieldset className="course">
                  <legend className="sr">{c.name || "New class"}</legend>
                  <label className="wide">
                    Class
                    <input
                      id={"class" + i}
                      placeholder="Course title"
                      required
                      maxLength={60}
                      pattern=".*\S.*"
                      value={c.name}
                      onChange={(e) => replace(i, { name: e.target.value })}
                    />
                  </label>
                  <label>
                    Level
                    <select
                      value={c.type}
                      onChange={(e) => replace(i, { type: e.target.value as ClassRow["type"] })}
                    >
                      {COURSE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {levels[t]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Credits
                    <input
                      type="number"
                      required
                      min=".01"
                      max="30"
                      step=".01"
                      value={number(c.credits)}
                      onChange={(e) => replace(i, { credits: e.target.valueAsNumber })}
                    />
                  </label>
                  <label>
                    {planned ? "Estimate" : "Grade"}
                    <select
                      value={c.grade ?? c.estimate}
                      onChange={(e) => replace(i, { [planned ? "estimate" : "grade"]: e.target.value })}
                    >
                      {letters.map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    School year
                    <select value={c.year} onChange={(e) => replace(i, { year: +e.target.value })}>
                      {[7, 8, 9, 10, 11, 12].map((n) => (
                        <option key={n} value={n}>
                          Grade {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Term
                    <select
                      value={c.term}
                      onChange={(e) => replace(i, { term: e.target.value as ClassRow["term"] })}
                    >
                      {terms.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <div className="row wide">
                    <button
                      type="button"
                      className="plain"
                      onClick={() =>
                        replace(i, planned ? { grade: c.estimate } : { grade: null, estimate: c.grade! })
                      }
                    >
                      {planned ? "Use as final" : "Move to planned"}
                    </button>
                    <button
                      type="button"
                      className="plain warning"
                      aria-label={"Remove " + (c.name || "class")}
                      onClick={() => edit({ courses: book.courses.filter((_, j) => i !== j) })}
                    >
                      Remove
                    </button>
                  </div>
                </fieldset>
              </details>
            ),
        )}
        <button
          type="button"
          className="outline"
          disabled={book.courses.length >= 100}
          onClick={() => add(planned)}
        >
          Add {planned ? "planned" : "finished"} class
        </button>
      </section>
    );
  }
  return (
    <>
      <Title
        description={
          s.demo
            ? "Sample plan for " +
              s.profile.name +
              ". Start with blank grades to try your own numbers, then save to keep your changes."
            : "Enter your grades and try different scenarios before you save."
        }
      >
        Academics
      </Title>
      <div className="gradeLinks row">
        <a href="#Academics/goal">Target grade solver</a>
        <a href="#Academics/planned">Planned classes</a>
        <a href="#Academics/transcript">Transcript</a>
        <a href="#Academics/subject-heading">Graduation by subject</a>
      </div>
      <form
        className="columns"
        onReset={(e) => {
          e.preventDefault();
          set(s.book);
          notify("Restored saved values");
        }}
        onInvalid={(e) => {
          const parent = (e.target as HTMLElement).closest("details");
          if (parent) parent.open = true;
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (valid.success) {
            update({ ...s, book: valid.data });
            notify("Saved to your plan");
          }
        }}
      >
        <div>
          <Cumulative book={book} edit={edit} error={error} message={message} />
          <section className="sheet" id="goal">
            <h2>Set a GPA goal</h2>
            <div className="pair">
              <label>
                Target
                <input
                  type="number"
                  required
                  step=".01"
                  min="0"
                  max={book.scale === "weighted" ? 6 : 4}
                  value={number(book.target)}
                  onChange={(e) => edit({ target: e.target.valueAsNumber })}
                />
              </label>
              <label>
                Scale
                <select
                  value={book.scale}
                  onChange={(e) => edit({ scale: e.target.value as RecordBook["scale"] })}
                >
                  <option value="unweighted">Unweighted</option>
                  <option value="weighted">Weighted</option>
                </select>
              </label>
            </div>
            <details>
              <summary>School rules and study time</summary>
              <p>Base points range from 0 to 4. An A+ counts as 4. Add these bonuses for passing grades only.</p>
              <div className="pair">
                {(Object.keys(book.weights) as (keyof typeof book.weights)[]).map((k) => (
                  <label key={k}>
                    {levels[k]} bonus
                    <input
                      type="number"
                      min="0"
                      max="2"
                      step=".01"
                      required
                      value={number(book.weights[k])}
                      onChange={(e) => edit({ weights: { ...book.weights, [k]: e.target.valueAsNumber } })}
                    />
                  </label>
                ))}
                <label>
                  Graduation credits
                  <input
                    type="number"
                    required
                    min="0"
                    step=".01"
                    max="500"
                    value={number(book.required)}
                    onChange={(e) => edit({ required: e.target.valueAsNumber })}
                  />
                </label>
                <label>
                  Study hours per week
                  <input
                    type="number"
                    required
                    min="0"
                    max="100"
                    value={number(book.weeklyLimit)}
                    onChange={(e) => edit({ weeklyLimit: e.target.valueAsNumber })}
                  />
                </label>
              </div>
              <p className="note">Zero turns off credit or workload reminders.</p>
            </details>
          </section>
          <div className="mobile">
            {valid.success ? <Forecast book={valid.data} /> : <p className="warning">{error}</p>}
          </div>
          <Requirements book={book} edit={edit} />
          {rows(true)}
          {rows(false)}
          <div className="sheet row">
            <button>Save academics</button>
            <button className="outline" type="reset">
              Reset changes
            </button>
            <span role="status">
              {!valid.success ? error : message === "Saved to your plan" ? "Academics saved" : message}
            </span>
          </div>
        </div>
        <div className="desktop" tabIndex={0} role="region" aria-label="Live GPA forecast">
          {valid.success ? <Forecast book={valid.data} /> : <p role="alert">{error}</p>}
        </div>
      </form>
    </>
  );
}
