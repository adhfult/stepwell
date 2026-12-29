import { useState } from "react";
import { readScorecard, type ImportResult, type Metrics } from "../src/lib/planner/scorecard";
import { Source } from "./ui";

const dollars = (n: number | null) =>
  n === null
    ? "Unavailable"
    : n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const share = (n: number | null) =>
  n === null ? "Unavailable" : n.toLocaleString("en-US", { style: "percent", maximumFractionDigits: 1 });

export function Indicators({ data }: { data: Metrics }) {
  return (
    <section>
      <h3>From your institution CSV</h3>
      <dl className="facts">
        <div>
          <dt>In-state tuition and fees</dt>
          <dd>{dollars(data.inState)}</dd>
        </div>
        <div>
          <dt>Out-of-state tuition and fees</dt>
          <dd>{dollars(data.outOfState)}</dd>
        </div>
        <div>
          <dt>Average annual net price</dt>
          <dd>{dollars(data.net)}</dd>
        </div>
        <div>
          <dt>Undergraduates receiving Pell Grants</dt>
          <dd>{share(data.pell)}</dd>
        </div>
        {data.completion4 !== null && (
          <div>
            <dt>Completion at a four-year school</dt>
            <dd>{share(data.completion4)}</dd>
          </div>
        )}
        {data.completionShort !== null && (
          <div>
            <dt>Completion at a shorter program school</dt>
            <dd>{share(data.completionShort)}</dd>
          </div>
        )}
        {data.completion4 === null && data.completionShort === null && (
          <div>
            <dt>Completion</dt>
            <dd>Unavailable</dd>
          </div>
        )}
      </dl>
      <p className="note">
        Completion covers first-time, full-time students finishing within 150% of normal time. Net price reflects
        average costs after grants and scholarships. Your costs may differ. Check the file’s reporting years.
      </p>
    </section>
  );
}

export function ImportScorecard({
  data,
  loaded,
}: {
  data?: ImportResult;
  loaded: (value?: ImportResult) => void;
}) {
  const [progress, setProgress] = useState<number>();
  const [error, report] = useState("");
  return (
    <details className="term">
      <summary>Import tuition, aid and completion data</summary>
      <p>
        Download the{" "}
        <Source href="https://collegescorecard.ed.gov/data/">College Scorecard institution file</Source> and unzip
        it. Choose the institution CSV, usually named Most-Recent-Cohorts-Institution.csv. Use public college data
        only.
      </p>
      <label>
        Institution CSV
        <input
          type="file"
          accept=".csv,text/csv"
          disabled={progress !== undefined}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            e.target.value = "";
            loaded(undefined);
            report("");
            setProgress(0);
            try {
              loaded(await readScorecard(file, setProgress));
            } catch (err) {
              report(err instanceof Error ? err.message : "Unable to read the file.");
            } finally {
              setProgress(undefined);
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {progress !== undefined && <p role="status">Reading locally / {progress}%</p>}
      {data && (
        <>
          <p role="status">
            {data.matched.size} matched. {data.skipped} rows skipped. The school ID, name and state must agree.
            Duplicate or incomplete records can be skipped.
          </p>
          <button className="plain" onClick={() => loaded(undefined)}>
            Clear imported figures
          </button>
        </>
      )}
      <p className="note">
        Figures stay in memory until you leave this screen. Stepwell does not upload or save the file. Reporting
        years can vary across metrics. Check the official source before deciding.
      </p>
    </details>
  );
}
