import { FeeEvidence } from "../src/components/fee-evidence";
import { ReportListing } from "./feedback";
import { CycleBrowser, CycleCard } from "./cycles";
import { allRecords, laterRecords } from "../src/lib/planner/catalog";
import { cycles, datedRows } from "../src/lib/planner/cycles";
import { useMemo, useState } from "react";
import {
  beforeCutoff,
  experienceDirectories,
  experienceGroups,
  locationMatches,
  noPastCutoffs,
} from "../src/lib/planner/localExperiences";
import { ChallengeCards, filteredChallenges } from "./challenges";
import { challenges } from "../src/lib/planner/challenges";
import { fields, states } from "../src/lib/planner/model";
import { days, matches, type Match } from "../src/lib/planner/matches";
import { FILES, localSources } from "../src/lib/scholarships/local";
import { CA, FL, NY, PA, TX } from "../data/counties.json";
import { Filter, Save, Source, Title, type Props } from "./ui";

const byState: Record<string, string[][]> = { CA, FL, NY, PA, TX };
const directories = Object.values(FILES).flat();
const pageSize = 8;
const searchText = (s: string) => s.toLowerCase().replaceAll("’", "'").trim();
function More({ count, limit, increase }: { count: number; limit: number; increase: () => void }) {
  return count > limit ? (
    <button type="button" className="outline" onClick={increase}>
      Show {Math.min(count - limit, pageSize)} more
    </button>
  ) : null;
}

export function Directory({ s, today }: Props) {
  const [region, select] = useState(Object.hasOwn(FILES, s.profile.state) ? s.profile.state : "");
  const [county, pick] = useState("");
  const [term, search] = useState("");
  const [kind, choose] = useState("All sources");
  const [limit, setLimit] = useState(pageSize);
  const countyList = byState[region] ?? [];
  const regionSites = region ? FILES[region] : directories;
  const rows = (county ? localSources(regionSites, county) : regionSites)
    .filter(
      (site) =>
        kind === "All sources" || (kind === "Colleges" ? site.kind === "college" : site.kind === "foundation"),
    )
    .filter((site) => searchText(site.name + " " + site.serves).includes(searchText(term)));
  return (
    <>
      <a href="#Opportunities">Back to opportunities</a>
      <Title description="Search college and community foundation pages for local awards. Each page can cover many scholarships with different requirements.">
        Scholarship directories
      </Title>
      <div className="sheet">
        <div className="pair">
          <label>
            Directory state
            <select
              value={region}
              onChange={(e) => {
                select(e.target.value);
                pick("");
                setLimit(pageSize);
              }}
            >
              <option value="">All five states</option>
              {Object.keys(FILES).map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Search directories
            <input
              type="search"
              placeholder="College or community"
              value={term}
              onChange={(e) => {
                search(e.target.value);
                setLimit(pageSize);
              }}
            />
          </label>
        </div>
        <Filter
          items={["All sources", "Foundations", "Colleges"]}
          current={kind}
          choose={(v) => {
            choose(v);
            pick("");
            setLimit(pageSize);
          }}
        />
        {region && kind !== "Colleges" && (
          <label>
            Local foundations by county
            <select
              value={county}
              onChange={(e) => {
                pick(e.target.value);
                setLimit(pageSize);
              }}
            >
              <option value="">All counties and sources</option>
              {countyList.map(([id, name]) => (
                <option value={id} key={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        <p role="status">
          {rows.length} of {directories.length} directories.{" "}
          {county
            ? "County matches appear first, followed by statewide foundations."
            : kind === "Colleges"
              ? "College pages may include campus-specific requirements."
              : region
                ? "Choose a county to narrow the list to foundations."
                : "Choose a state to look up foundations by county."}{" "}
          This filter stays on this screen.
        </p>
        <p className="note">
          These are dated references. Check the provider for fees, deadlines and who can apply. The main list
          includes funding for all 50 states and DC.
        </p>
      </div>
      {!rows.length && <p>No sources found. Try a different county or clear your search.</p>}
      {rows.slice(0, limit).map((site) => (
        <article key={site.id} className="sheet">
          <p className="note">
            {site.id.slice(0, 2).toUpperCase()} / {site.kind === "college" ? "College" : "Community foundation"}
          </p>
          <h2>{site.name}</h2>
          <p>{site.serves}</p>
          <ReportListing id={site.id} title={site.name} />
          <Source href={site.url}>Scholarships at {site.name}</Source>
          <p className="note">
            Source checked {site.checked_on}.{" "}
            {days(site.checked_on, today) > 90 ? "Older record. Verify current details." : ""}
          </p>
        </article>
      ))}
      <More count={rows.length} limit={limit} increase={() => setLimit(limit + pageSize)} />
    </>
  );
}

function ExperienceFinder({
  data,
  home,
  selected,
  choose,
}: {
  data: Match[];
  home: string;
  selected: string;
  choose: (region: string) => void;
}) {
  const groups = experienceGroups(data, home);
  return (
    <details>
      <summary>Find internships and research</summary>
      {home && groups[0].count === 0 && (
        <p>No {home} experiences appear in this search. Try local job services below.</p>
      )}
      {!home && (
        <p>
          <a href="#Profile">Set a home state</a> to compare local and out-of-state listings.
        </p>
      )}
      <p className="note">
        Choose a location to reset filters and browse high school experiences. Counts include summer programs and
        unknown deadlines. Past cutoffs and archives are excluded.
      </p>
      <div className="row filters">
        {groups
          .filter((group) => group.count > 0)
          .map(({ region, count }) => (
            <button
              type="button"
              key={region}
              className="outline"
              aria-pressed={selected === region}
              onClick={() => choose(region)}
            >
              {region === home ? "In " + home : region} ({count})
            </button>
          ))}
      </div>
      <p className="note">
        US sites have no listed state. Check residency rules, commute and housing costs. Narrow your search by
        opportunity type in Filters and sort.
      </p>
      <p>
        <Source href={experienceDirectories.youth}>CareerOneStop youth programs</Source> helps you find local job
        services. Search <Source href={experienceDirectories.federal}>USAJOBS</Source> for federal internships by
        location. Check each posting for high school eligibility.
      </p>
      <p className="note">
        These external directories require internet access. Stepwell sends no profile details.
      </p>
    </details>
  );
}

function Listing({ x, ...props }: Props & { x: Match }) {
  const distance = x.date ? days(props.today, x.date) : null;
  const soon = distance !== null && distance <= 30 && x.active;
  return (
    <article id={x.id} className="sheet">
      <div className="between">
        <b className={x.stale || !x.active ? "warning" : ""}>{x.status}</b>
        <Save {...props} id={x.id} />
      </div>
      <h2>{x.title}</h2>
      <p className="note">
        {x.type} / {x.location} / {x.sponsor}
      </p>
      {x.laterStage && (
        <p>
          <b>After high school / {x.stages.join(", ")}</b>
        </p>
      )}
      {x.commitment && (
        <p className="warning">
          <strong>Commitment to check</strong> / {x.commitment}
        </p>
      )}
      {x.review && (
        <p className={x.disputed ? "warning" : "note"}>
          Your check / {x.review.day} / {x.review.outcome}
          {!x.recentlyChecked && !x.disputed && " / Check again for this cycle"}
        </p>
      )}
      {x.topics.length > 0 && <p className="note">{x.topics.join(" · ")}</p>}
      <p>{x.fit.join(". ")}.</p>
      <dl className="facts">
        <div>
          <dt>Deadline</dt>
          <dd>
            {x.deadline}
            {soon && (
              <b className="warning">
                {" "}
                / Next date {distance === 0 ? "today" : distance === 1 ? "tomorrow" : "in " + distance + " days"}
              </b>
            )}
          </dd>
        </div>
        <div>
          <dt>Award or pay</dt>
          <dd>
            {x.benefit}
            {x.freeParticipation && " / Participation or tuition covered in record. Check expenses."}
          </dd>
        </div>
        <div>
          <dt>Application fee</dt>
          <dd>
            <span className={x.feeKind === "zero" ? undefined : "warning"}>{x.fee}</span>
            <FeeEvidence review={x.feeReview} />
          </dd>
        </div>
        <div>
          <dt>Check first</dt>
          <dd>{x.missing.join(". ") || "Confirm all rules with the provider"}</dd>
        </div>
      </dl>
      <details>
        <summary>Eligibility and commitment</summary>
        <p>{x.eligibility}</p>
        <p>
          <b>Commitment</b> / {x.effort}
        </p>
        {!x.archived && <p>{x.description}</p>}
      </details>
      <p className="note">
        Source checked {x.checked}.{" "}
        {x.stale
          ? "Older record. Recheck all details before relying on them."
          : "Confirm this cycle with the provider."}
      </p>
      <ReportListing id={x.id} title={x.title} />
      <Source href={x.official}>Official source at {new URL(x.official).hostname}</Source>
    </article>
  );
}
const defaults = {
  section: "Profile matches",
  region: "",
  term: "",
  field: "",
  kind: "All types",
  free: false,
  when: "Any deadline",
  order: "Best fit",
  paid: false,
  covered: false,
  fafsa: false,
  stage: "All stages",
};
export function Opportunities({ anchor, ...props }: Props & { anchor?: string }) {
  const { s, today } = props;
  const competition = challenges.some((c) => c.id === anchor) || anchor === "competitions";
  const initialSection =
    !anchor || anchor.startsWith("cycle-") || anchor === "programs" || anchor === "dates"
      ? "This cycle"
      : competition
        ? "Competitions"
        : anchor
          ? laterRecords.some((x) => x.id === anchor)
            ? "After high school"
            : "All records"
          : defaults.section;
  const shortcuts = new Map([
    ["funding", "Funding"],
    ["experience", "Experience"],
    ["internship", "Internship"],
  ]);
  const [filters, set] = useState({
    ...defaults,
    section: initialSection,
    kind: shortcuts.get(anchor ?? "") ?? defaults.kind,
    stage: shortcuts.has(anchor ?? "") ? "High school" : defaults.stage,
    field: fields.find((_, i) => anchor === "field-" + i) ?? ("" as string),
  });
  const [limit, more] = useState(pageSize);
  const [focus, highlight] = useState(anchor);
  function change(part: Partial<typeof defaults>) {
    set({ ...filters, ...part });
    more(pageSize);
    highlight(undefined);
  }
  const { section, term, field, region, kind, free, when, order, paid, covered, fafsa, stage } = filters;
  const needsCatalog = section !== "This cycle" && section !== "Competitions";
  const data = useMemo(() => (needsCatalog ? matches(s, today, true) : []), [needsCatalog, s, today]);
  const highSchool = data.filter((x) => !x.laterStage);
  const after = data.length - highSchool.length;
  const later = section === "After high school";
  const words = searchText(term).split(/\s+/);
  const rows = data.filter((x) => {
    if (section !== "Saved" && section !== "All records" && x.laterStage !== later) return false;
    if (field && !x.topics.some((f) => f === field)) return false;
    if (stage !== "All stages" && !x.stages.some((value) => value === stage)) return false;
    if (fafsa && !x.needsFafsa) return false;
    if (section === "Profile matches" && !x.active) return false;
    if (section === "Future options" && x.status !== "Future option") return false;
    if (section === "Saved" && !s.saved.includes(x.id)) return false;
    if (kind !== "All types" && x.kind !== kind && x.type !== kind) return false;
    if (free && x.feeKind !== "zero") return false;
    if (covered && !x.freeParticipation) return false;
    if (paid && !x.paid) return false;
    if (!locationMatches(x, region, s.profile.state)) return false;
    if (when === noPastCutoffs && !beforeCutoff(x)) return false;
    if (when === "Within 30 days" && (!x.date || days(today, x.date) > 30)) return false;
    if (when === "Upcoming dates" && !x.date) return false;
    if (when === "Typical dates" && !x.typical) return false;
    if (when === "Rolling" && !x.rolling) return false;
    const text = searchText(
      [
        x.title,
        x.sponsor,
        x.description,
        x.eligibility,
        x.type,
        x.commitment,
        x.benefit,
        x.location,
        ...x.topics,
        ...x.fit,
      ].join(" "),
    );
    return words.every((word) => text.includes(word));
  });
  if (order === "Nearest deadline") rows.sort((a, b) => (a.date ?? "z").localeCompare(b.date ?? "z"));
  if (order === "Recently checked") rows.sort((a, b) => b.checked.localeCompare(a.checked));
  // A named item should remain visible even when descriptions of many other
  // records include the same words (for example, TEACH Grant).
  const query = searchText(term);
  if (order === "Best fit" && query) {
    const titleRank = (row: Match) =>
      searchText(row.title) === query ? 2 : searchText(row.title).includes(query) ? 1 : 0;
    rows.sort((a, b) => titleRank(b) - titleRank(a));
  }
  if (focus) rows.sort((a, b) => Number(b.id === focus) - Number(a.id === focus));
  const filterCount = [
    region,
    kind !== defaults.kind,
    when !== defaults.when,
    order !== defaults.order,
    paid,
    covered,
    fafsa,
    stage !== "All stages",
    free,
  ].filter(Boolean).length;
  const saved = section === "Saved";
  const catalogView = section !== "Competitions";
  const challengeRows = !catalogView || saved ? filteredChallenges(s, term, field, saved, focus) : [];
  const savedDates = saved
    ? cycles.filter((x) => {
        const text = searchText([x.title, x.provider, x.subject, x.location, x.eligibility, x.type].join(" "));
        return s.saved.includes(x.id) && (!field || x.subject === field) && words.every((w) => text.includes(w));
      })
    : [];
  const savedIds = new Set(s.saved);
  const savedCount = [allRecords, cycles, challenges].reduce(
    (total, collection) => total + collection.filter((x) => savedIds.has(x.id)).length,
    0,
  );
  const resultCount = (catalogView ? rows.length : 0) + savedDates.length + challengeRows.length;
  const sections = [
    "This cycle",
    "Profile matches",
    "Future options",
    "All records",
    "After high school",
    "Competitions",
    "Saved",
  ];
  const header = (
    <div className="browseHeading">
      <h1>Opportunities</h1>
      <select
        aria-label="Collection"
        value={section}
        onChange={(e) => change({ ...defaults, section: e.target.value })}
      >
        {sections.map((name) => (
          <option key={name} value={name}>
            {name === "Saved" ? "Saved (" + savedCount + ")" : name}
          </option>
        ))}
      </select>
    </div>
  );
  if (section === "This cycle")
    return (
      <>
        {header}
        <CycleBrowser {...props} anchor={focus} />
      </>
    );
  const regionName = s.profile.state || "national options";
  return (
    <>
      {header}
      <div className="sheet browseTools">
        <div className="between">
          <b>
            {saved ? "Saved opportunities" : !catalogView ? "Competition leads" : "Matching for " + regionName}
          </b>
          <a href="#Directory">Find local scholarship directories</a>
        </div>
        {!saved && (
          <p className="note">
            <a href={anchor === "dates" ? "#Opportunities" : "#Opportunities/dates"}>
              Browse {datedRows(today, s).length} current dates and events
            </a>
            . Timing in this collection may be unconfirmed.
          </p>
        )}
        {catalogView && section !== "Saved" && (
          <div className="row categories" aria-label="Browse high school records">
            {["Funding", "Internship", "Research", "Summer program"].map((k) => (
              <button
                key={k}
                className="plain"
                onClick={() => change({ ...defaults, section: "All records", kind: k, stage: "High school" })}
              >
                {k === "Funding" ? "Scholarships and grants" : k === "Research" ? k : k + "s"} (
                {highSchool.filter((x) => x.type === k || x.kind === k).length})
              </button>
            ))}
          </div>
        )}
        {later && (
          <p className="callout">
            For planning ahead. These records require a later stage of education or adult status. You can save them
            for later. They stay out of your weekly actions.
          </p>
        )}
        {section === "All records" && (
          <p className="note">
            Includes other states, later stages and closed cycles. Use the education stage filter to narrow the
            list.
          </p>
        )}
        <div className="pair">
          <label>
            Search opportunities
            <input
              type="search"
              placeholder="Name, subject or sponsor"
              value={term}
              onChange={(e) => change({ term: e.target.value })}
            />
          </label>
          <label>
            Subject
            <select value={field} onChange={(e) => change({ field: e.target.value })}>
              <option value="">All subjects</option>
              {(saved ? [...fields, "General"] : fields).map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
        </div>
        {field && field !== "General" && (
          <p className="note">
            Subject tags are clues from the listing. General funding may have no subject tag.{" "}
            <a href={"#Programs/field-" + fields.findIndex((f) => f === field)}>Browse related programs</a>
          </p>
        )}
        {(term || field) && section !== "Saved" && (
          <div className="row">
            {section !== "All records" && (
              <button
                className="plain"
                onClick={() => change({ ...defaults, section: "All records", term, field })}
              >
                Search all records
              </button>
            )}
            {section !== "Competitions" && (
              <button
                className="plain"
                onClick={() => change({ ...defaults, section: "Competitions", term, field })}
              >
                Search competitions
              </button>
            )}
          </div>
        )}
        {(saved || !catalogView) && (
          <div className="between">
            <b role="status">
              {resultCount} {resultCount === 1 ? "result" : "results"} / {saved ? savedCount : challenges.length}{" "}
              records
            </b>
            {(term || field) && (
              <button className="plain" onClick={() => change({ term: "", field: "" })}>
                Clear search
              </button>
            )}
          </div>
        )}
        {catalogView && !saved && (
          <>
            <details className="term">
              <summary>Filters and sort{filterCount ? " (" + filterCount + " active)" : ""}</summary>
              <div className="pair term">
                <label>
                  Opportunity type
                  <select
                    value={kind}
                    onChange={(e) =>
                      change({
                        kind: e.target.value,
                        region:
                          e.target.value === "Funding" && ["US sites", "Online", "Other states"].includes(region)
                            ? ""
                            : region,
                      })
                    }
                  >
                    {["All types", "Funding", "Experience", "Internship", "Research", "Summer program"].map(
                      (k) => (
                        <option key={k}>{k}</option>
                      ),
                    )}
                  </select>
                </label>
                <label>
                  Deadline window
                  <select value={when} onChange={(e) => change({ when: e.target.value })}>
                    {[
                      "Any deadline",
                      "Within 30 days",
                      "Upcoming dates",
                      "Typical dates",
                      "Rolling",
                      noPastCutoffs,
                    ].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Sort by
                  <select value={order} onChange={(e) => change({ order: e.target.value })}>
                    <option>Best fit</option>
                    <option>Nearest deadline</option>
                    <option>Recently checked</option>
                  </select>
                </label>
                {(later || section === "All records") && (
                  <label>
                    Education stage
                    <select value={stage} onChange={(e) => change({ stage: e.target.value })}>
                      {[
                        "All stages",
                        ...(later ? [] : ["High school"]),
                        "College",
                        "Graduate school",
                        "Adult learner",
                      ].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                )}
                {(section === "All records" || later) && (
                  <label>
                    Listed location
                    <select value={region} onChange={(e) => change({ region: e.target.value })}>
                      <option value="">All locations</option>
                      <option value="National">No listed state</option>
                      {kind !== "Funding" && (
                        <optgroup label="Experiences only">
                          <option value="US sites">US sites without a state tag</option>
                          <option value="Online">Online</option>
                          {s.profile.state && <option value="Other states">Other states</option>}
                        </optgroup>
                      )}
                      {states.map((st) => (
                        <option key={st}>{st}</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <div className="row filters">
                <label className="check">
                  <input type="checkbox" checked={free} onChange={(e) => change({ free: e.target.checked })} />
                  No fee in record
                </label>
                <label className="check">
                  <input type="checkbox" checked={paid} onChange={(e) => change({ paid: e.target.checked })} />
                  Paid experiences
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={covered}
                    onChange={(e) => change({ covered: e.target.checked })}
                  />
                  Participation or tuition covered
                </label>
                <label className="check">
                  <input type="checkbox" checked={fafsa} onChange={(e) => change({ fafsa: e.target.checked })} />
                  FAFSA flagged in record
                </label>
                <button className="plain" onClick={() => change({ ...defaults, section })}>
                  Reset filters
                </button>
              </div>
            </details>
            <p role="status">
              <b>{rows.length} results</b> /{" "}
              {section === "All records" ? data.length : later ? after : highSchool.length} records.{" "}
              <a href="#Profile">Edit profile</a>
              {filterCount > 0 && (
                <span className="note">
                  {" "}
                  ·{" "}
                  {[stage, kind, when, region, order]
                    .filter(
                      (x) => x && ![defaults.stage, defaults.kind, defaults.when, defaults.order].includes(x),
                    )
                    .join(" · ")}
                </span>
              )}
              {filterCount > 0 && (
                <button className="plain" onClick={() => change({ ...defaults, section })}>
                  Clear filters
                </button>
              )}
            </p>
            {!later && (
              <ExperienceFinder
                data={data}
                home={s.profile.state}
                selected={kind === "Experience" && when === noPastCutoffs ? region : ""}
                choose={(value) =>
                  change({
                    ...defaults,
                    section: "All records",
                    region: value,
                    kind: "Experience",
                    stage: "High school",
                    when: noPastCutoffs,
                  })
                }
              />
            )}
            <details>
              <summary>How to read these results</summary>
              <p>
                Profile matches include national listings and options in your state. Choose All records to see
                other locations and closed cycles. Where grade rules are unclear we show college funding as a
                future option before grade 12. Early steps may apply.
              </p>
              <p>
                Dates come from saved sponsor records. Confirm eligibility, fees and timing yourself. After 90 days
                we flag records for review. After 365 days we archive them. Upcoming dates use specific recorded
                dates. Typical dates show recurring patterns without assuming a year. No-fee results exclude
                unknown fees. Participation and travel costs may still apply.
              </p>
            </details>
          </>
        )}
      </div>
      {catalogView && !rows.length && section !== "Saved" && (
        <p>
          No results.{" "}
          <button className="plain" onClick={() => change({ ...defaults, section: "All records" })}>
            Show all records
          </button>
        </p>
      )}
      {saved && !savedCount && <p>Save an opportunity to see it here.</p>}
      {(saved ? savedCount > 0 : !catalogView) && !resultCount && (
        <p>No matches. Try another subject or search term.</p>
      )}
      <div className="resultsGrid">
        {savedDates.map((x) => (
          <CycleCard key={x.id} x={x} {...props} />
        ))}
        {catalogView && rows.slice(0, limit).map((x) => <Listing key={x.id} x={x} {...props} />)}
      </div>
      {catalogView && <More count={rows.length} limit={limit} increase={() => more(limit + pageSize)} />}
      <ChallengeCards {...props} rows={challengeRows} />
    </>
  );
}
