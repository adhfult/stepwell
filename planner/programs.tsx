import { ReportListing } from "./feedback";
import { directions } from "../src/lib/planner/directions";
import { datedRows, programTypes } from "../src/lib/planner/cycles";
import { useState } from "react";
import { fields, states } from "../src/lib/planner/model";
import { stateName } from "../src/lib/profile/options";
import { schoolDirectory } from "../src/lib/planner/colleges";
import { matchPrograms, trials } from "../src/lib/planner/paths";
import { Source, Filter, Save, type Props } from "./ui";

const study = [
  "Statistics, spreadsheets and programming",
  "Economics, accounting and public speaking",
  "Physics, algebra and computing",
  "Biology, chemistry and communication",
  "Studio art, visual storytelling and critique",
  "Geometry, technical drawing and shop safety",
  ...directions.map(d=>d.career[2]),
];
const checks = {
  "Bachelor’s":
    "Check first-year prerequisites, admission to the major and any additional portfolio or lab requirements.",
  Associate:
    "Ask which credits transfer to your intended four-year program and which courses require separate admission.",
  Certificate:
    "Confirm total tool and exam costs, hands-on hours and whether local employers recognize the credential.",
  Apprenticeship:
    "Confirm minimum age, wages, safety training, transport and whether the employer is accepting trainees.",
  Undecided: "Check entry requirements with the provider.",
};
type Option = ReturnType<typeof matchPrograms>[number];
function Details({ x }: { x: Option }) {
  const school = schoolDirectory().byName.get(x.school);
  const field = fields.indexOf(x.fields[0]);
  return (
    <details>
      <summary>Preparation and next steps</summary>
      <dl className="facts">
        <div>
          <dt>Subjects to explore</dt>
          <dd>{study[field]}</dd>
        </div>
        <div>
          <dt>Try this field</dt>
          <dd>{trials[field]}</dd>
        </div>
        <div>
          <dt>Ask the provider</dt>
          <dd>{checks[x.route]}</dd>
        </div>
      </dl>
      <div className="stack">
        {school?.reference && (
          <Source href={"https://nces.ed.gov/collegenavigator/?id=" + school.reference.id + "#programs"}>
            Check the program list on College Navigator
          </Source>
        )}
        {school?.aid && <Source href={school.aid.url}>Scholarships at {x.school}</Source>}
        {x.fields.map((f) => (
          <a key={f} href={"#Opportunities/field-" + fields.indexOf(f)}>
            Explore {f.toLowerCase()} opportunities
          </a>
        ))}
      </div>
      <ReportListing id={x.id} title={x.school + " · " + x.title} />
    </details>
  );
}
export function Programs(props: Props & { anchor?: string }) {
  const { s, anchor } = props;
  const dated = datedRows(props.today, s).filter((x) => programTypes.has(x.type));
  const list = matchPrograms(s);
  const [filters, set] = useState({
    view: !anchor && list.some((x) => x.recommended) ? "Top matches" : "All programs",
    term: "",
    route: "",
    state: "",
    field: fields.find((_, i) => anchor === "field-" + i) ?? ("" as string),
  });
  const [limit, more] = useState(8);
  const [focus, highlight] = useState(anchor);
  function change(part: Partial<typeof filters>) {
    set({ ...filters, ...part });
    more(8);
    highlight(undefined);
  }
  const { view, term, route, state, field } = filters;
  const words = term.trim().toLowerCase().split(/\s+/);
  const matches = list.filter((x) => {
    const text = [
      x.title,
      x.school,
      stateName(x.location),
      x.location,
      x.focus,
      x.route,
      new URL(x.url).hostname,
      ...x.fields,
    ]
      .join(" ")
      .toLowerCase();
    return (
      (!state || x.location === state) &&
      (!field || x.fields.some((f) => f === field)) &&
      (!route || x.route === route) &&
      (view === "Saved" ? s.saved.includes(x.id) : view === "Top matches" ? x.recommended : true) &&
      words.every((w) => text.includes(w))
    );
  });
  // Apply the shortlist after search so a school outside the first eight can still surface.
  const rows = view === "Top matches" ? matches.slice(0, 8) : matches;
  if (focus) rows.sort((a, b) => Number(b.id === focus) - Number(a.id === focus));
  return (
    <>
      <div className="browseHeading">
        <h1>Programs</h1>
        <a className="button" href="#Opportunities/programs">
          Browse {dated.length} dated programs and events
        </a>
      </div>
      <div className="sheet browseTools">
        <div className="between">
          <b>Degrees and training</b>
          <a href="#Colleges">Find more colleges and campus scholarships</a>
        </div>
        <p className="note">Compare examples below. Check enrollment and dates with the provider.</p>
        <div className="searchBar">
          <Filter
            current={view}
            items={["Top matches", "All programs", "Saved"]}
            choose={(v) => change({ view: v })}
          />
          <label>
            Find a field, school or state
            <input type="search" value={term} onChange={(e) => change({ term: e.target.value })} />
          </label>
        </div>
        <details>
          <summary>Filter by field, route or location</summary>
          <div className="filterGrid">
            <label>
              Field of study
              <select value={field} onChange={(e) => change({ field: e.target.value })}>
                <option value="">All fields</option>
                {fields.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            <label>
              Training route
              <select value={route} onChange={(e) => change({ route: e.target.value })}>
                <option value="">All routes</option>
                {[...new Set(list.map((x) => x.route))].map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Program location
              <select value={state} onChange={(e) => change({ state: e.target.value })}>
                <option value="">Every location</option>
                <option>Online</option>
                <option value="US">National directory</option>
                {states.map((st) => (
                  <option key={st} value={st}>
                    {stateName(st)} ({st})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </details>
        {(state || route || field) && <p className="note">{[field, route, state].filter(Boolean).join(" · ")}</p>}
        <div className="between term">
          <b role="status">
            {rows.length} {rows.length === 1 ? "result" : "results"} · {list.length} total
          </b>
          <button
            className="plain"
            onClick={() => change({ term: "", state: "", field: "", route: "", view: "All programs" })}
          >
            Clear and show all
          </button>
        </div>
        <details>
          <summary>How to compare</summary>
          <p>
            Top matches shows up to eight results based on an interest, quiz path or strong course grade. We also
            weigh training route, location and costs you enter in My plan. A course title with an A or B is a clue.
            Only schools can confirm prerequisites, availability, admission and financial aid.
          </p>
        </details>
      </div>
      {!rows.length && (
        <p>
          Try all programs, change your filters or <a href="#Profile">add interests</a>.
        </p>
      )}
      <div className="resultsGrid">
        {rows.slice(0, limit).map((x) => (
          <article key={x.id} id={x.id} className="sheet">
            <div className="cardHeading">
              <span>
                {x.school} / {x.location}
              </span>
              <Save {...props} id={x.id} />
            </div>
            <h2>{x.title}</h2>
            <p>
              <b>{x.route}. </b>
              {x.focus}
            </p>
            <p>
              {x.reasons.length ? x.reasons.join(". ") + "." : "Explore an alternative outside your preferences."}
            </p>
            <p className="note">
              {[...x.gaps, "Confirm prerequisites, fees and availability"].join(". ")}. Example pending live
              verification.
            </p>
            <Details x={x} />
            {s.saved.includes(x.id) && (
              <p>
                {x.cost}. <a href="#Plan/comparison">Compare saved programs</a>
              </p>
            )}
            <Source href={x.url}>
              Look up {x.title} at {x.school}
            </Source>
          </article>
        ))}
      </div>
      {rows.length > limit && (
        <button className="outline" onClick={() => more(limit + 8)}>
          Show {Math.min(8, rows.length - limit)} more
        </button>
      )}
    </>
  );
}
