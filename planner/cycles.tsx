import { ReportListing } from "./feedback";
import { useMemo, useState } from "react";
import { cycles, cycleStatus, isCurrent, inCycle, programTypes, type Cycle } from "../src/lib/planner/cycles";
import { byFit, cycleMatcher, type CycleFit } from "../src/lib/planner/cycle-matches";
import { days } from "../src/lib/planner/matches";
import { fields } from "../src/lib/planner/model";
import { SourceCheck } from "./source-check";
import { Save, Source, type Props } from "./ui";

export function CycleCard({ x, ...props }: Props & { x: Cycle }) {
  const status = cycleStatus(x, props.today);
  const directory = !["provider", "cocoa", "tiger"].includes(x.source);
  const fit = cycleMatcher(props.s, props.today)(x);
  const until = fit.next.day ? days(props.today, fit.next.day) : Infinity;
  const active = inCycle(x, props.today);
  return (
    <article className="sheet" id={x.id}>
      <div className="between">
        <b className={active && status !== "Date uncertain" && !fit.review.disputed ? "listingStatus" : "warning"}>
          {fit.review.disputed ? "You flagged a change" : status}
        </b>
        <Save {...props} id={x.id} />
      </div>
      <h2>{x.title}</h2>
      <p>
        {x.provider} · {x.type} · {x.location}
        {x.format && " · " + x.format}
      </p>
      {fit.conflicts.length > 0 ? (
        <p className="warning">{fit.conflicts.join(" · ")}</p>
      ) : (
        fit.reasons.length > 0 && <p className="fitReason">{fit.reasons.join(" · ")}</p>
      )}
      {fit.notes.length > 0 && <p className="note">{fit.notes.join(" · ")}</p>}
      {status === "Date uncertain" && (
        <p className="warning">
          The provider has not confirmed this date for the current cycle. Check before making plans.
        </p>
      )}
      {status === "Unavailable" && <p className="warning">{x.eligibility}</p>}
      {status !== "Unavailable" && (
        <dl className="facts">
          {x.opens && (
            <div>
              <dt>Listed opening</dt>
              <dd>{x.opens}</dd>
            </div>
          )}
          {x.earlyDate && (
            <div>
              <dt>{x.earlyKind}</dt>
              <dd>
                {x.earlyDate}
                {x.earlyDate < props.today && " · Passed"}
              </dd>
            </div>
          )}
          {x.aidDate && (
            <div>
              <dt>Financial aid</dt>
              <dd>
                {x.aidDate}
                {x.aidDate < props.today && " · Passed"}
              </dd>
            </div>
          )}
          <div>
            <dt>{x.deadlineKind || (directory ? "Reported deadline" : "Application deadline")}</dt>
            <dd>{x.deadline || "No cutoff listed. Check capacity before traveling."}</dd>
          </div>
          {x.event && (
            <div>
              <dt>Event starts</dt>
              <dd>{x.event}</dd>
            </div>
          )}
        </dl>
      )}
      {x.source === "provider" && active && (
        <p className="note">
          Entry fee · {x.fee === "Unverified" ? "Check with provider" : x.fee}
          {x.costType === "charge" && " · " + x.cost}
        </p>
      )}
      {active && x.deadline && until <= 14 && (
        <p className="warning">
          {until === 0
            ? "Listed for today. Check the cutoff time and time zone."
            : status === "Confirmed open"
              ? fit.next.kind + " in " + until + (until === 1 ? " day." : " days.")
              : "Check the listed " +
                fit.next.kind.toLowerCase() +
                " date with the provider before relying on " +
                fit.next.day +
                "."}
        </p>
      )}
      <p className="note">
        {(directory ? "Directory dated " : x.source === "provider" ? "Provider checked " : "Organizer dated ") +
          x.sourceDate}
        {fit.review.recentlyChecked && " · You checked " + fit.review.review?.day}
      </p>
      <details>
        <summary>Eligibility, fees and sources</summary>
        <dl className="facts">
          {status !== "Unavailable" && (
            <div>
              <dt>Eligibility to check</dt>
              <dd>{x.eligibility}</dd>
            </div>
          )}
          <div>
            <dt>Application or entry fee</dt>
            <dd>
              {x.fee}
              {x.feeNote && <p className="note">{x.feeNote}</p>}
            </dd>
          </div>
          <div>
            <dt>Program cost or aid</dt>
            <dd>{x.cost}</dd>
          </div>
        </dl>
        <p className="note">
          {x.source === "provider" ? (
            status === "Unavailable" ? (
              "Review the provider's notice before making plans."
            ) : (
              "Stepwell checked the published window. Confirm places and requirements directly."
            )
          ) : (
            <>
              {directory ? "Directory report" : "Organizer source"} dated {x.sourceDate}. Reviewed {x.checked}.{" "}
              {directory
                ? "Stepwell has no direct provider confirmation."
                : "Check registration and remaining places directly."}
            </>
          )}
        </p>
        <div className="row">
          {x.evidence
            .filter((url) => url !== x.url)
            .map((url, i) => (
              <Source key={url} href={url}>
                {x.source === "provider" ? "Provider details" : "Source"} {i + 1}
              </Source>
            ))}
        </div>
        <ReportListing id={x.id} title={x.title} />
      </details>
      <Source href={x.url}>Check with {x.provider}</Source>
      {(fit.review.review || props.s.saved.includes(x.id)) && <SourceCheck item={fit.review} {...props} />}
    </article>
  );
}

const defaults = {
  term: "",
  type: "All types",
  status: "Current dates",
  subject: "",
  view: "Best fit first",
  near: false,
  home: false,
  free: false,
  online: false,
};
const current = (r: CycleFit) => isCurrent(r.status) && !r.review.disputed;

export function CycleBrowser({ anchor, ...props }: Props & { anchor?: string }) {
  const { today, s } = props;
  const initial = cycles.find((x) => x.id === anchor);
  const [selected, focus] = useState(initial);
  const [filters, set] = useState({
    ...defaults,
    type: anchor === "programs" ? "Programs and experiences" : "All types",
  });
  const [limit, more] = useState(8);
  function change(part: Partial<typeof filters>) {
    set({ ...filters, ...part });
    focus(undefined);
    more(8);
  }
  const { term, type, status, subject, view, near, home, free, online } = filters;
  const words = term.trim().toLowerCase().split(/\s+/);
  const matches = useMemo(() => cycles.map(cycleMatcher(s, today)), [s, today]);
  const candidates = matches.filter((r) =>
    status === "Flagged by me"
      ? r.review.disputed
      : status === "Current dates"
        ? current(r)
        : r.status === status && !r.review.disputed,
  );
  const rows = selected
    ? [selected]
    : candidates
        .filter((r) => {
          const { x } = r;
          const text = [x.title, x.location, x.provider, x.subject, x.eligibility, x.type, x.format, ...x.states]
            .join(" ")
            .toLowerCase();
          return (
            (type === "All types" ||
              (type === "Programs and experiences" ? programTypes.has(x.type) : x.type === type)) &&
            (!subject || subject === x.subject) &&
            (view !== "Profile shortlist" || r.suggested) &&
            (!near || (r.next.day >= today && days(today, r.next.day) <= 30)) &&
            (!home || r.home) &&
            (!free || r.free) &&
            (!online || x.format === "online") &&
            words.every((w) => text.includes(w))
          );
        })
        .sort(view === "Earliest date" ? (a, b) => a.next.day.localeCompare(b.next.day) : byFit)
        .map((r) => r.x);
  const count = (label: string) => matches.filter((r) => !r.review.disputed && r.status === label).length;
  const confirmed = count("Confirmed open");
  const flagged = matches.filter((x) => x.review.disputed).length;
  const anyCurrent = matches.some(current);
  const summary = [
    status !== defaults.status && status,
    type !== defaults.type && type,
    subject,
    near && "Next 30 days",
    home && s.profile.state,
    online && "Online",
    free && "Free to apply or enter",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <div className="sheet browseTools">
        <div className="between">
          <b>Application dates and events</b>
          <a href="#Directory">Find local scholarship directories</a>
        </div>
        <p className="note">
          {confirmed
            ? "Confirm availability and eligibility with providers."
            : "No openings confirmed in the past week."}{" "}
          <a href="#Profile">Edit profile</a>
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
            {confirmed > 0 && (
              <button
                className="outline"
                aria-pressed={status === "Confirmed open"}
                onClick={() => change({ ...defaults, status: "Confirmed open" })}
              >
                Confirmed open ({confirmed})
              </button>
            )}
            <button
              className="outline"
              aria-pressed={status === "Signup advertised"}
              onClick={() => change({ ...defaults, status: "Signup advertised" })}
            >
              Organizer signups ({count("Signup advertised")})
            </button>
            <button
              className="outline"
              aria-pressed={status === "Upcoming"}
              onClick={() => change({ ...defaults, status: "Upcoming" })}
            >
              Opening later ({count("Upcoming")})
            </button>
          </div>
        </div>
        <details>
          <summary>Filter dates and subjects</summary>
          <div className="filterGrid">
            <label>
              Timing or evidence
              <select value={status} onChange={(e) => change({ status: e.target.value })}>
                {[
                  "Current dates",
                  "Confirmed open",
                  "Signup advertised",
                  "Check availability",
                  "Date uncertain",
                  "Upcoming",
                  "Unavailable",
                  "Closed by provider",
                  "Flagged by me",
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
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
          <div className="row">
            <label className="check">
              <input type="checkbox" checked={near} onChange={(e) => change({ near: e.target.checked })} />
              Next 30 days
            </label>
            {s.profile.state && (
              <label className="check">
                <input type="checkbox" checked={home} onChange={(e) => change({ home: e.target.checked })} />
                Listed in {s.profile.state}
              </label>
            )}
            <label className="check">
              <input type="checkbox" checked={online} onChange={(e) => change({ online: e.target.checked })} />
              Online format
            </label>
            <label className="check">
              <input type="checkbox" checked={free} onChange={(e) => change({ free: e.target.checked })} />
              Free to apply or enter
            </label>
          </div>
          <p className="note">
            Your shortlist uses interests, quiz paths, grades, location and study preferences. It leaves out dates
            marked uncertain and windows that have yet to open. Known grade or local conflicts stay out. Unknown
            rules still need checking. Free entry may involve program or travel costs.
          </p>
        </details>
        {summary && <p className="note">{summary}</p>}
        <div className="between term dateResults">
          <select
            aria-label="Order dated opportunities"
            value={view}
            onChange={(e) => change({ view: e.target.value })}
          >
            <option>Best fit first</option>
            <option>Profile shortlist</option>
            <option>Earliest date</option>
          </select>
          <b role="status">
            {selected ? "Selected listing" : rows.length === 1 ? "1 result" : rows.length + " results"}
          </b>
          <button className="plain" onClick={() => change(defaults)}>
            Reset<span className="sr"> search</span>
          </button>
        </div>
        {flagged > 0 && (
          <button className="plain" onClick={() => change({ ...defaults, status: "Flagged by me" })}>
            Review flagged listings ({flagged})
          </button>
        )}
        {s.saved.some((id) => id.startsWith("cycle-")) && <a href="#Plan">Review saved dates</a>}
      </div>
      {!rows.length && (
        <p className="sheet">
          {status === "Confirmed open" && !confirmed
            ? "No current provider checks confirm an open application."
            : "No matches for these filters."}{" "}
          {anyCurrent ? (
            <button className="plain" onClick={() => change(defaults)}>
              Show all current dates
            </button>
          ) : (
            "The local catalog needs a fresh review. Check saved links"
          )}{" "}
          or <a href="#Directory">check local sources</a>.
        </p>
      )}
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
