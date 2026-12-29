import { cycles, cycleStatus } from "../src/lib/planner/cycles";
import { useState } from "react";
import { challenges } from "../src/lib/planner/challenges";
import { subjectProgress } from "../src/lib/planner/requirements";
import { calculate, fmt, goalText } from "../src/lib/planner/academic";
import { matches, type Match, label, monday, plus } from "../src/lib/planner/matches";
import { rank, matchPrograms } from "../src/lib/planner/paths";
import { weekly, record, candidates } from "../src/lib/planner/week";
import { Title, type Props } from "./ui";

function ProviderDate({ milestone, checked }: { milestone: string; checked: string }) {
  return (
    <span className="note">
      <b>Provider date</b> / {milestone} <span>(checked {checked})</span>
    </span>
  );
}

export function Mark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" width="38" height="38">
      <path fill="#0B5D66" d="M1 3h36v8H10v9h9v9h18v8H10v-9H1z" />
      <path fill="#F2C12E" d="M20 13h17v8H20z" />
    </svg>
  );
}

export function Today({ s, update, today }: Props) {
  const { profile: p, book } = s;
  const actions = weekly(s, today);
  const bits = calculate(book);
  const top = rank(s)[0];
  const done = actions.filter((t) => t.done).length;
  const minutes = actions.reduce((n, t) => n + (t.done ? 0 : t.minutes), 0);
  const week = monday(today);
  return (
    <>
      <div className="hero">
        <div>
          <div className="calendar">
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path d="M2 4h16v14H2zM6 1v6m8-6v6M2 9h16" />
            </svg>
            {label(week)} to {label(plus(week, 6))}
          </div>
          <h1>Your week{p.name ? ", " + p.name : ""}</h1>
          <p>
            {!actions.length
              ? "Review your plan for more ideas."
              : done === actions.length
                ? "You finished this week’s actions."
                : `${actions.length - done} action${actions.length - done === 1 ? "" : "s"} left in about ${minutes} minutes.`}
          </p>
        </div>
      </div>
      {s.demo && (
        <div className="demo between">
          <span>
            Sample plan for {p.name}, class of {p.year}
          </span>
          <a href="#Start">Create my own plan</a>
        </div>
      )}
      <div className="columns">
        <section className="sheet tasks">
          <div className="between">
            <h2>Weekly actions</h2>
            <span aria-live="polite">
              {done} of {actions.length} done
            </span>
          </div>
          <progress max={actions.length || 1} value={done} aria-label="Actions complete" />
          {actions.length === 0 && (
            <p>
              No tasks fit the remaining choices. <a href="#Plan">Review hidden tasks</a> or{" "}
              <a href="#Profile">change your time budget</a>.
            </p>
          )}
          {actions.map((t) => (
            <div key={t.id} className={"task" + (t.done ? " completed" : "")}>
              <label className="tick">
                <input
                  type="checkbox"
                  checked={t.done}
                  aria-label={"Complete task, " + t.title}
                  onChange={(e) => update(record(s, t.id, e.target.checked ? "done" : null, today))}
                />
              </label>
              <div>
                <div className="taskmeta">
                  <span>{t.to}</span>
                  <span>{t.minutes} min</span>
                  <span>{t.done ? "Done" : "Plan for " + label(t.due)}</span>
                </div>
                <h3>
                  <a href={"#" + t.to + (t.anchor ? "/" + t.anchor : "")}>{t.title}</a>
                </h3>
                <p>{t.why}</p>
                {t.providerDate && <ProviderDate {...t.providerDate} />}
                {!t.done && (
                  <details>
                    <summary>Change action</summary>
                    <div className="row">
                      {t.canSnooze ? (
                        <button className="plain" onClick={() => update(record(s, t.id, "later", today))}>
                          Snooze to next week
                        </button>
                      ) : (
                        <span className="note">You can’t snooze past this week’s provider date.</span>
                      )}
                      <button className="plain" onClick={() => update(record(s, t.id, "swap", today))}>
                        Replace this week
                      </button>
                      <button className="plain" onClick={() => update(record(s, t.id, "dismiss", today))}>
                        Dismiss
                      </button>
                    </div>
                  </details>
                )}
              </div>
            </div>
          ))}
          <p className="note">
            Planned days are suggestions. Confirm provider dates at the source. <a href="#Plan">Review activity</a>
          </p>
        </section>
        <aside aria-label="Plan summary">
          <section className="sheet snapshot">
            <h2>GPA snapshot</h2>
            {bits.graded > 0 ? (
              <>
                <div className="between">
                  <strong className="big">{fmt(bits.current)}</strong>
                  <b>Goal {fmt(book.target)}</b>
                </div>
                <div className="note">{book.scale === "unweighted" ? "Unweighted" : "Weighted"} GPA</div>
                <p>{goalText(book)}</p>
              </>
            ) : (
              <p>Enter your earlier GPA or a final grade.</p>
            )}
            <a href="#GPA">Cumulative GPA calculator</a>
          </section>
          <section className="sheet direction">
            <h2>{top.score ? "Top path" : "Your interests"}</h2>
            {top.score ? (
              <>
                <h3>{top.name}</h3>
                <p>{top.reasons.slice(0, 2).join(". ")}.</p>
              </>
            ) : (
              <p>Choose some interests or try the short quiz.</p>
            )}
            <a href="#Explore">Explore three paths</a>
          </section>
        </aside>
      </div>
    </>
  );
}

function SourceCheck({ item, s, update, today }: Props & { item: Match }) {
  function setCheck(outcome?: "Same details" | "Changed or unavailable") {
    const sourceChecks = { ...s.sourceChecks };
    if (outcome)
      sourceChecks[item.id] = {
        day: today,
        version: item.checked,
        outcome,
        milestone: item.milestone ?? item.deadline,
      };
    else delete sourceChecks[item.id];
    update({ ...s, sourceChecks });
  }
  return (
    <div>
      {item.review && (
        <p role="status" className={item.disputed ? "warning" : "note"}>
          Your check / {item.review.day} / {item.review.outcome}
          {!item.recentlyChecked && !item.disputed && " / Check again for this cycle"}
        </p>
      )}
      <details className="screen-only">
        <summary>Record a personal source check</summary>
        <p>
          Compare the cycle, deadline, fee and eligibility on the official page. A change removes this lead from
          current suggestions until you clear the flag or the record changes. This note stays on your device.
        </p>
        <div className="row">
          <button className="outline" onClick={() => setCheck("Same details")}>
            Same details
          </button>
          <button className="outline" onClick={() => setCheck("Changed or unavailable")}>
            Changed or unavailable
          </button>
          {item.review && (
            <button className="plain" onClick={() => setCheck()}>
              Clear check
            </button>
          )}
        </div>
      </details>
    </div>
  );
}
function Comparison({ options }: { options: ReturnType<typeof matchPrograms> }) {
  const [chosen, select] = useState(() => options.slice(0, 3).map((o) => o.id));
  const shown = options.length <= 3 ? options : options.filter((x) => chosen.includes(x.id));
  return (
    <div id="comparison">
      <h3>Compare programs</h3>
      {options.length > 3 && (
        <fieldset>
          <legend>Choose up to three</legend>
          {options.map((x) => (
            <label className="check" key={x.id}>
              <input
                type="checkbox"
                checked={chosen.includes(x.id)}
                disabled={shown.length >= 3 && !chosen.includes(x.id)}
                onChange={(e) => select(e.target.checked ? [...chosen, x.id] : chosen.filter((id) => id !== x.id))}
              />
              {x.title} · {x.school}
            </label>
          ))}
        </fieldset>
      )}
      {shown.length > 0 && (
        <div className="compare" role="region" aria-label="Program comparison" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">Program</th>
                {shown.map((x) => (
                  <th scope="col" key={x.id}>
                    {x.title}
                    <br />
                    {x.school}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {["Route", "Location", "Yearly cost", "Focus", "Check first"].map((row, i) => (
                <tr key={row}>
                  <th scope="row">{row}</th>
                  {shown.map((x) => (
                    <td key={x.id}>
                      {[x.route, x.location, x.cost, x.focus, x.gaps.join(". ") || "Entry requirements"][i]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="note">Enter net costs below. Confirm each program with the school.</p>
    </div>
  );
}
export function Plan(props: Props) {
  const { s, update, today } = props;
  const programs = matchPrograms(s);
  const savedPrograms = programs.filter((x) => s.saved.includes(x.id));
  const savedCycles = cycles.filter((x) => s.saved.includes(x.id));
  const savedChallenges = challenges.filter((x) => s.saved.includes(x.id));
  const items = [
    ...programs.map((x) => ({ ...x, link: "#Programs/", status: x.school })),
    ...matches(s, today, true).map((x) => ({ ...x, link: "#Opportunities/" })),
  ];
  const saved = items.filter((x) => s.saved.includes(x.id));
  const tasks = candidates(s, today);
  const actions = weekly(s, today);
  return (
    <div className="reading">
      <Title
        description={`Grade ${s.profile.grade}, class of ${s.profile.year}. ${s.profile.minutes} minutes available each week.`}
      >
        My plan
      </Title>
      <section className="sheet">
        <h2>Academic goal</h2>
        <p>
          Current cumulative GPA · {fmt(calculate(s.book).current)} {s.book.scale}
        </p>
        <p>
          {fmt(s.book.target)} {s.book.scale}. {goalText(s.book)}
        </p>
        <a href="#GPA">Cumulative GPA calculator</a>
        {s.book.requirements && (
          <>
            <h2>Graduation by subject</h2>
            <p className="note">
              Based on your school rules and assigned classes. Confirm credit with your school.
            </p>
            <ul>
              {subjectProgress(s.book).rows.map(({ subject, completed, projected, remaining }) => (
                <li key={subject.id}>
                  <b>{subject.name}</b> / {completed ?? "Unknown"} completed, {projected ?? "unknown"} projected.{" "}
                  {remaining === null
                    ? "Check requirements and assignments."
                    : remaining + " remaining after plan."}
                </li>
              ))}
            </ul>
          </>
        )}
        <h2>Paths to explore</h2>
        <ol>
          {rank(s).map((x) => (
            <li key={x.name}>
              {x.name}
              {!x.score ? " (example)" : ""}
            </li>
          ))}
        </ol>
        <a href="#Explore">Review your results</a>
      </section>
      <section className="sheet">
        <h2>This week</h2>
        {actions.length === 0 && <p>No actions scheduled.</p>}
        {actions.map((action) => (
          <p key={action.id}>
            <b>{action.done ? "Completed" : "Plan for " + label(action.due)}</b> / {action.minutes} minutes
            <br />
            {action.title}
            {action.providerDate && (
              <>
                <br />
                <ProviderDate {...action.providerDate} />
              </>
            )}
          </p>
        ))}
        <a href="#Today">Update actions</a>
      </section>
      <section className="sheet">
        <h2>Saved options</h2>
        {saved.some((x) => "cost" in x) && (
          <p>
            Compare your own annual net costs after grants and scholarships. Use the same year and include living
            expenses.{" "}
            {s.profile.budget === undefined ? (
              <a href="#Profile">Set an annual budget</a>
            ) : (
              "Your yearly budget is $" + s.profile.budget.toLocaleString("en-US") + "."
            )}
          </p>
        )}
        {!!savedPrograms.length && <Comparison options={savedPrograms} />}
        {savedChallenges.map((x) => (
          <div className="history" key={x.id}>
            <a href={"#Opportunities/" + x.id}>{x.title}</a>
            <p>{x.organizer} · Competition lead. Deadline, entry rules and fees unverified.</p>
            <button className="plain" onClick={() => update({ ...s, saved: s.saved.filter((id) => id !== x.id) })}>
              Remove from saved
            </button>
          </div>
        ))}
        {savedCycles.map((x) => (
          <div key={x.id} className="history">
            <a href={"#Opportunities/" + x.id}>{x.title}</a>
            <p>
              {cycleStatus(x, today)} · {x.deadline ? "Listed deadline " + x.deadline : "Event " + x.event} ·{" "}
              {x.provider}
            </p>
            <p>Check entry rules and availability with the provider. Application fee · {x.fee}</p>
            <button
              className="plain screen-only"
              onClick={() => update({ ...s, saved: s.saved.filter((id) => id !== x.id) })}
            >
              Remove from saved
            </button>
          </div>
        ))}
        {!saved.length && !savedCycles.length && !savedChallenges.length && (
          <p>
            Save <a href="#Programs">programs</a> and <a href="#Opportunities">opportunities</a> to compare here.
          </p>
        )}
        {saved.map((x) => (
          <div key={x.id} className="history">
            <a href={x.link + x.id}>{x.title}</a>
            <p>{x.status}</p>
            {"cost" in x ? (
              <>
                <p>
                  {x.route} / {x.location}. {x.cost}.
                </p>
                <p>{[...x.reasons, ...x.gaps].join(". ")}</p>
                <form
                  className="row"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const raw = new FormData(event.currentTarget).get("net");
                    const prices = { ...s.prices };
                    if (raw) prices[x.id] = { amount: Number(raw), day: today };
                    else delete prices[x.id];
                    update({ ...s, prices });
                  }}
                >
                  <label>
                    Estimated annual net cost ($)
                    <input
                      type="number"
                      min="0"
                      max="1000000"
                      name="net"
                      placeholder="Unknown"
                      defaultValue={s.prices[x.id]?.amount ?? ""}
                    />
                  </label>
                  <button className="outline">Update cost</button>
                </form>
              </>
            ) : (
              <p>
                {x.laterStage && (
                  <>
                    <b>After high school / {x.stages.join(", ")}</b>
                    <br />
                  </>
                )}
                {x.commitment && (
                  <>
                    <strong className="warning">{x.commitment}</strong>
                    <br />
                  </>
                )}
                Deadline / {x.deadline} <br />
                Application fee / {x.fee}.{" "}
                <a href={x.official} rel="noopener noreferrer" target="_blank">
                  Official source
                </a>{" "}
                checked {x.checked}.
              </p>
            )}
            {"official" in x && <SourceCheck item={x} {...props} />}
            <button
              className="plain screen-only"
              onClick={() => update({ ...s, saved: s.saved.filter((id) => id !== x.id) })}
            >
              Remove from saved
            </button>
          </div>
        ))}
      </section>
      <section className="sheet">
        <h2>Action history</h2>
        <p>
          Up to three actions appear each week. Upcoming deadlines, academic needs and saved options take priority.
          Completed actions take a four-week break. Snoozed tasks get priority next week if they still fit.
        </p>
        {!s.events.length && <a href="#Today">See this week’s actions</a>}
        {s.events.map((e) => (
          <div key={e.id} className="between history">
            <div>
              <b>
                {tasks.find((t) => t.id === e.id)?.title ??
                  items.find((x) => x.id === e.id)?.title ??
                  "Previous planning task"}
              </b>
              <br />
              {{ done: "Completed", later: "Snoozed", dismiss: "Dismissed", swap: "Replaced" }[e.result]} on{" "}
              {e.day}
            </div>
            <button className="outline" onClick={() => update(record(s, e.id, null, today))}>
              Undo
            </button>
          </div>
        ))}
      </section>
      <div className="row">
        <button onClick={() => window.print()}>Print plan</button>
        <a href="#Profile">Edit profile and privacy</a>
      </div>
    </div>
  );
}
