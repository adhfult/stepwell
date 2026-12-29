import { ReportListing } from "./feedback";
import { challengeMatches } from "../src/lib/planner/challenges";
import { Save, Source, type Props } from "./ui";

export function filteredChallenges(
  student: Props["s"],
  term: string,
  field: string,
  saved: boolean,
  focus?: string,
) {
  const rows = challengeMatches(student).filter(
    (x) =>
      (!saved || student.saved.includes(x.id)) &&
      (!field || x.topics.some((f) => f === field)) &&
      term
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every((word) =>
          [x.title, x.organizer, x.check, x.trial, ...x.topics].join(" ").toLowerCase().includes(word),
        ),
  );
  if (focus) rows.sort((a, b) => Number(b.id === focus) - Number(a.id === focus));
  return rows;
}

export function ChallengeCards({ rows, ...props }: Props & { rows: ReturnType<typeof filteredChallenges> }) {
  if (!rows.length) return null;
  return (
    <>
      <p className="callout" role="status">
        {rows.length} competition leads · No sponsor check date available. Confirm eligibility, deadline, fees and
        whether a cycle is open with each organizer. These leads stay out of weekly actions.
      </p>
      {rows.map((x) => (
        <article key={x.id} id={x.id} className="sheet">
          <div className="between">
            <b>{x.organizer}</b>
            <Save {...props} id={x.id} />
          </div>
          <h2>{x.title}</h2>
          <p>
            {x.topics.join(" · ")}
            {x.path && " / Related to " + x.path.name.toLowerCase()}
          </p>
          <p>
            <b>Eligibility and entry</b> · {x.check}
          </p>
          <p>
            <b>Try it first</b> · {x.trial}
          </p>
          <p className="note">Deadline, application fee and current availability unverified.</p>
          <ReportListing id={x.id} title={x.title} />
          <Source href={x.url}>Check with {x.organizer}</Source>
        </article>
      ))}
    </>
  );
}
