import type { Match } from "../src/lib/planner/matches";
import type { Props } from "./ui";
export function SourceCheck({
  item,
  s,
  update,
  today,
}: Props & {
  item: Pick<Match, "id" | "review" | "checked" | "milestone" | "deadline" | "recentlyChecked" | "disputed">;
}) {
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
