import { calculate, fmt } from "../src/lib/planner/academic";
import type { GradeSummary, RecordBook } from "../src/lib/planner/model";

type Props = {
  book: RecordBook;
  edit: (part: Partial<RecordBook>) => void;
  error: string;
  message: string;
};
export function Cumulative({ book, edit, error, message }: Props) {
  const history = book.history ?? [];
  const result = error ? null : calculate(book);
  function add() {
    edit({
      history: [
        ...history,
        { label: history.length ? "Term " + (history.length + 1) : "Earlier GPA", credits: NaN, unweighted: NaN },
      ],
    });
    requestAnimationFrame(() => document.getElementById("credits-" + history.length)?.focus());
  }
  function replace(i: number, part: Partial<GradeSummary>) {
    edit({ history: history.map((t, j) => (i === j ? { ...t, ...part } : t)) });
  }
  return (
    <section className="sheet" id="calculator">
      <h2>Cumulative GPA calculator</h2>
      <p>
        Enter your existing GPA once, or add a summary for each earlier term. Include only classes missing from
        those summaries in your transcript.
      </p>
      {history.map((t, i) => (
        <fieldset className="pair history" key={i}>
          <legend>Summary {i + 1}</legend>
          <label>
            Period
            <input
              required
              maxLength={60}
              value={t.label}
              onChange={(e) => replace(i, { label: e.target.value })}
            />
          </label>
          <label>
            GPA credits
            <input
              id={"credits-" + i}
              type="number"
              step="any"
              min=".01"
              max="500"
              required
              value={Number.isFinite(t.credits) ? t.credits : ""}
              onChange={(e) => replace(i, { credits: e.target.valueAsNumber })}
            />
          </label>
          <label>
            Unweighted GPA
            <input
              type="number"
              step="any"
              min="0"
              max="4"
              required
              value={Number.isFinite(t.unweighted) ? t.unweighted : ""}
              onChange={(e) => replace(i, { unweighted: e.target.valueAsNumber })}
            />
          </label>
          <label>
            Weighted GPA (optional)
            <input
              type="number"
              step="any"
              min="0"
              max="6"
              value={t.weighted ?? ""}
              onChange={(e) =>
                replace(i, { weighted: e.target.value === "" ? undefined : e.target.valueAsNumber })
              }
            />
          </label>
          <label>
            Earned credits (optional)
            <input
              type="number"
              step="any"
              min="0"
              max={Number.isFinite(t.credits) ? t.credits : 500}
              value={t.earned ?? ""}
              onChange={(e) => replace(i, { earned: e.target.value === "" ? undefined : e.target.valueAsNumber })}
            />
          </label>
          <button
            type="button"
            className="plain warning"
            onClick={() => edit({ history: history.filter((_, j) => i !== j) })}
          >
            Remove summary {i + 1}
          </button>
        </fieldset>
      ))}
      {history.length > 0 && (
        <p className="note">
          Use the same credit units throughout. A blank weighted GPA uses the unweighted value. Only reported
          earned credits count toward graduation from these summaries. Subject requirements use individual classes.
        </p>
      )}
      <div className="row">
        <button type="button" className="outline" disabled={history.length >= 30} onClick={add}>
          {history.length ? "Add another term" : "Add prior GPA"}
        </button>
        {(book.courses.length > 0 || history.length > 0) && (
          <button type="button" className="plain" onClick={() => edit({ courses: [], history: [] })}>
            Start with blank grades
          </button>
        )}
      </div>
      {result && (
        <div aria-live="polite" className="callout">
          <div className="pair">
            <div>
              Unweighted GPA<strong className="big">{fmt(result.unweighted)}</strong>
            </div>
            <div>
              Weighted GPA<strong className="big">{fmt(result.weighted)}</strong>
            </div>
          </div>
          {+result.graded.toFixed(3)} GPA credits across {history.length} summaries and{" "}
          {book.courses.filter((c) => c.grade !== null).length} finished classes. Planned grades are excluded.
        </div>
      )}
      {error && (
        <p role="alert" className="warning">
          {error}
        </p>
      )}
      {result && result.graded > 0 && (
        <details>
          <summary>How we calculated your GPA</summary>
          <p>
            Multiply each grade or earlier GPA by its credits. Divide the total points by all graded credits,
            including failed classes. We round only for display.
          </p>
          {(["unweighted", "weighted"] as const).map((scale) => (
            <p key={scale}>
              {scale === "weighted" ? "Weighted" : "Unweighted"} / {+(result[scale]! * result.graded).toFixed(5)}{" "}
              points ÷ {+result.graded.toFixed(5)} credits = {fmt(result[scale])}
            </p>
          ))}
        </details>
      )}
      <div className="row term">
        <button>Save GPA and classes</button>
        <button type="reset" className="plain">
          Undo unsaved edits
        </button>
      </div>
      <p role="status">{message}</p>
    </section>
  );
}
