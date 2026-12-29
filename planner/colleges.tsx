import { useState } from "react";
import { schoolDirectory, findSchools } from "../src/lib/planner/colleges";
import { Indicators, ImportScorecard } from "./scorecard";
import type { ImportResult } from "../src/lib/planner/scorecard";
import { states } from "../src/lib/planner/model";
import { Title, Source } from "./ui";

export function Colleges() {
  const [term, search] = useState("");
  const [aid, select] = useState(false);
  const [limit, more] = useState(12);
  const [region, setRegion] = useState("");
  const [data, setData] = useState<ImportResult>();
  const [onlyImported, setOnly] = useState(false);
  const list = findSchools(term, aid).filter(
    (x) =>
      (!region || x.reference?.state === region) && (!onlyImported || !!data?.matched.has(x.reference?.id ?? -1)),
  );
  return (
    <>
      <a href="#Programs">Back to programs</a>
      <Title description="Look up a campus, then check its program catalog, admission requirements and net price calculator.">
        College finder
      </Title>
      <section className="sheet">
        <div className="pair">
          <label>
            College name or website
            <input
              type="search"
              placeholder="Try Pomona or illinois.edu"
              value={term}
              onChange={(e) => {
                search(e.target.value);
                more(12);
              }}
            />
          </label>
          <label>
            State in federal records
            <select
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                more(12);
              }}
            >
              <option value="">All, including unknown</option>
              {states.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="check term">
          <input
            type="checkbox"
            checked={aid}
            onChange={(e) => {
              select(e.target.checked);
              more(12);
            }}
          />
          Has a scholarship page in Stepwell
        </label>
        <ImportScorecard
          data={data}
          loaded={(v) => {
            setData(v);
            setOnly(!!v);
            more(12);
          }}
        />
        {data && (
          <label className="check term">
            <input
              type="checkbox"
              checked={onlyImported}
              onChange={(e) => {
                setOnly(e.target.checked);
                more(12);
              }}
            />
            Only schools with imported figures
          </label>
        )}
        <p role="status">
          {list.length.toLocaleString("en-US")} of {schoolDirectory().colleges.length.toLocaleString("en-US")}{" "}
          listings
        </p>
        <p className="note">
          From the 2024 IPEDS directory via the universities dataset. Only .edu listings are included. State and
          campus IDs use historical Scorecard and scholarship records. Filtering by state hides schools without a
          match. Names, addresses and identifiers can change. Confirm the school and its programs before sharing
          information.
        </p>
        <Source href="https://collegescorecard.ed.gov/">Check costs and outcomes on College Scorecard</Source>
      </section>
      {!list.length && (
        <p>
          No matches.{" "}
          <button
            className="plain"
            onClick={() => {
              search("");
              select(false);
              setOnly(false);
              setRegion("");
              more(12);
            }}
          >
            Reset college filters
          </button>
        </p>
      )}
      <div className="pair">
        {list.slice(0, limit).map((x) => {
          const metrics = x.reference && data?.matched.get(x.reference.id);
          return (
            <article className="sheet" key={x.name + x.url}>
              <h2>{x.name}</h2>
              <Source href={x.url}>Visit {x.domain}</Source>
              {x.reference && (
                <p>
                  <Source href={"https://nces.ed.gov/collegenavigator/?id=" + x.reference.id}>
                    NCES costs, aid and graduation rates / {x.reference.state}
                  </Source>
                </p>
              )}
              {metrics && <Indicators data={metrics} />}
              {x.aid && (
                <p>
                  <Source href={x.aid.url}>Scholarships at {x.name}</Source>
                  <br />
                  <span className="note">Source checked {x.aid.checked_on}. Confirm this cycle.</span>
                </p>
              )}
            </article>
          );
        })}
      </div>
      {list.length > limit && (
        <button className="outline" onClick={() => more(limit + 12)}>
          Show {Math.min(list.length - limit, 12)} more colleges
        </button>
      )}
    </>
  );
}
