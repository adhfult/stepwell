import { useState } from "react";
import { cycles, cycleStatus, datedRows, inCycle, programTypes, type Cycle } from "../src/lib/planner/cycles";
import { fields } from "../src/lib/planner/model";
import { Save, Source, type Props } from "./ui";

export function CycleCard({ x, ...props }: Props & { x: Cycle }) {
  const status = cycleStatus(x, props.today);
  const directory = x.source !== "provider" && x.source !== "cocoa";
  return (
    <article className="sheet" id={x.id}>
      <div className="between">
        <b className={inCycle(x, props.today) ? "" : "warning"}>{status}</b>
        <Save {...props} id={x.id} />
      </div>
      <h2>{x.title}</h2>
      <p>
        {x.provider} · {x.type} · {x.location}
      </p>
      <dl className="facts">
        {x.opens && (
          <div>
            <dt>Listed opening</dt>
            <dd>{x.opens}</dd>
          </div>
        )}
        <div>
          <dt>{directory ? "Reported deadline" : "Application deadline"}</dt>
          <dd>{x.deadline || "No cutoff listed. Check capacity before traveling."}</dd>
        </div>
        {x.event && (
          <div>
            <dt>Event starts</dt>
            <dd>{x.event}</dd>
          </div>
        )}
      </dl>
      <details>
        <summary>Eligibility, fees and sources</summary>
        <dl className="facts">
          <div>
            <dt>Eligibility to check</dt>
            <dd>{x.eligibility}</dd>
          </div>
          <div>
            <dt>Application or entry fee</dt>
            <dd>{x.fee}</dd>
          </div>
          <div>
            <dt>Program cost or aid</dt>
            <dd>{x.cost}</dd>
          </div>
        </dl>
        <p className="note">
          {directory ? "Directory report" : "Organizer source"} dated {x.sourceDate}. Reviewed {x.checked}.{" "}
          {directory
            ? "The provider has not confirmed these details to Stepwell."
            : "Check registration and remaining places directly."}
        </p>
        <div className="row">
          {x.source !== "provider" &&
            x.evidence.map((url, i) => (
              <Source key={url} href={url}>
                Source {i + 1}
              </Source>
            ))}
        </div>
      </details>
      <Source href={x.url}>Check with {x.provider}</Source>
    </article>
  );
}

export function CycleBrowser({ anchor, ...props }: Props & { anchor?: string }) {
  const { today, s } = props;
  const initial = cycles.find((x) => x.id === anchor);
  const [selected, focus] = useState(initial);
  const [filters, set] = useState({
    term: "",
    type: anchor === "programs" ? "Programs and experiences" : "All types",
    status: "Current dates",
    subject: "",
  });
  const [limit, more] = useState(8);
  function change(part: Partial<typeof filters>) {
    set({ ...filters, ...part });
    focus(undefined);
    more(8);
  }
  const { term, type, status, subject } = filters;
  const words = term.trim().toLowerCase().split(/\s+/);
  const candidates =
    status === "Current dates" ? datedRows(today) : cycles.filter((x) => cycleStatus(x, today) === status);
  const rows = selected
    ? [selected]
    : candidates.filter((x) => {
        const text = [x.title, x.location, x.provider, x.subject, x.eligibility, x.type].join(" ").toLowerCase();
        return (
          (type === "All types" ||
            (type === "Programs and experiences" ? programTypes.has(x.type) : x.type === type)) &&
          (!subject || subject === x.subject) &&
          words.every((w) => text.includes(w))
        );
      });
  const confirmed = cycles.filter((x) => cycleStatus(x, today) === "Confirmed open").length;
  return (
    <>
      <div className="sheet browseTools">
        <div className="between">
          <b>Application dates and events</b>
          <a href="#Directory">Find local scholarship directories</a>
        </div>
        <p className="note">
          As of {today}, {confirmed} openings were confirmed by providers in the past week. Check availability and
          eligibility before applying.
        </p>
        <div className="searchBar">
          <label>
            Find a program or sponsor
            <input
              type="search"
              placeholder="Business, Chicago, AI…"
              value={term}
              onChange={(e) => change({ term: e.target.value })}
            />
          </label>
          <div className="row quickDates">
            <button
              className="outline"
              aria-pressed={status === "Signup advertised"}
              onClick={() => change({ term: "", subject: "", type: "All types", status: "Signup advertised" })}
            >
              Organizer signups ({cycles.filter((x) => cycleStatus(x, today) === "Signup advertised").length})
            </button>
            <button
              className="outline"
              aria-pressed={status === "Upcoming"}
              onClick={() => change({ term: "", subject: "", type: "All types", status: "Upcoming" })}
            >
              Opening later ({cycles.filter((x) => cycleStatus(x, today) === "Upcoming").length})
            </button>
          </div>
        </div>
        <details>
          <summary>Filter dates and subjects</summary>
          <div className="filterGrid">
            <label>
              Timing or evidence
              <select value={status} onChange={(e) => change({ status: e.target.value })}>
                {["Current dates", "Confirmed open", "Signup advertised", "Check availability", "Upcoming"].map(
                  (k) => (
                    <option key={k}>{k}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Category
              <select value={type} onChange={(e) => change({ type: e.target.value })}>
                {["All types", "Programs and experiences", ...new Set(cycles.map((x) => x.type))].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Subject
              <select value={subject} onChange={(e) => change({ subject: e.target.value })}>
                <option value="">All subjects</option>
                {[...fields, "General"]
                  .filter((f) => cycles.some((x) => x.subject === f))
                  .map((k) => (
                    <option key={k}>{k}</option>
                  ))}
              </select>
            </label>
          </div>
          <p className="note">
            Current dates exclude passed deadlines, future application starts and records due for review. Listings
            include all regions and grade levels.
          </p>
        </details>
        {(status !== "Current dates" || subject || type !== "All types") && (
          <p className="note">{[status, type, subject].filter(Boolean).join(" · ")}</p>
        )}
        <div className="between term">
          <b role="status">
            {selected ? "Selected listing" : rows.length === 1 ? "1 result" : rows.length + " results"}
          </b>
          <button
            className="plain"
            onClick={() => change({ term: "", type: "All types", status: "Current dates", subject: "" })}
          >
            Reset search
          </button>
        </div>
        {s.saved.some((id) => id.startsWith("cycle-")) && <a href="#Plan">Review saved dates</a>}
      </div>
      {!rows.length && <p>No matching listings for that evidence level and search.</p>}
      <div className="resultsGrid">
        {rows.slice(0, limit).map((x) => (
          <CycleCard key={x.id} x={x} {...props} />
        ))}
      </div>
      {rows.length > limit && (
        <button className="outline" onClick={() => more(limit + 8)}>
          Show more dates
        </button>
      )}
    </>
  );
}
