import { betaSeconds } from "./feedback";
import { useRef, useState } from "react";
import {
  blank,
  profile,
  routes,
  states,
  schools,
  grades,
  constraints,
  samples,
  ageRanges,
  type Profile,
} from "../src/lib/planner/model";
import { experiences, plans, nextMoves, strengths, values } from "../src/lib/planner/aspirations";
import { rank } from "../src/lib/planner/paths";
import { Choices, Title, navigate, type Props } from "./ui";
import { InterestPicker } from "./interest-picker";

export function ProfileForm({
  s,
  update,
  fresh,
  remember,
  cancel,
}: Props & { fresh: boolean; remember: boolean; cancel: string }) {
  const [p, set] = useState<Profile>(() => (fresh ? blank().profile : s.profile));
  const preview = useRef<HTMLElement>(null);
  const [error, warn] = useState("");
  const [persist, keep] = useState(fresh ? false : remember);
  const paths = rank({ ...s, profile: p, answers: fresh ? [] : s.answers }).filter((x) => x.score > 0);
  function pick(
    key: "grade" | "state" | "school" | "age" | "route" | "plan",
    title: string,
    options: readonly (string | number)[],
  ) {
    return (
      <label>
        {title}
        <select
          value={String(p[key])}
          onChange={(e) => {
            const v = e.target.value;
            if (key === "grade") set({ ...p, grade: +v, year: p.year ? p.year + p.grade - Number(v) : 0 });
            else set({ ...p, [key]: v });
          }}
        >
          {options.map((o) => (
            <option key={o} value={o}>
              {o || "Skip"}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <>
      <Title
        description={
          betaSeconds
            ? "Use a fictional nickname, interests and goals for the beta."
            : "Use a nickname and leave out personal details. You can change your choices later."
        }
      >
        {fresh ? "Make your own plan" : "Your profile"}
      </Title>
      <form
        className="profileGrid"
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = profile.safeParse(p);
          if (!parsed.success) {
            warn(parsed.error.issues[0].message);
            return;
          }
          if (fresh && !s.demo && !confirm("Replace your existing plan on this device?")) return;
          const base = fresh ? blank() : s;
          const events =
            base.profile.nextStep === parsed.data.nextStep
              ? base.events
              : base.events.filter((e) => e.id !== "personal-step");
          update({ ...base, events, profile: parsed.data }, persist);
          navigate("Today");
        }}
      >
        <div className="profileSections">
          <button
            type="button"
            className="jumpPreview outline"
            onClick={() => {
              preview.current?.focus();
              preview.current?.scrollIntoView({ block: "start" });
            }}
          >
            Preview &amp; save ↓
          </button>
          <section className="sheet stack" id="ambitions">
            <h2>Where you’re headed</h2>
            <div className="pair">
              <label>
                Nickname (optional)
                <input
                  autoComplete="off"
                  maxLength={28}
                  placeholder="What should we call you?"
                  value={p.name}
                  onChange={(e) => set({ ...p, name: e.target.value })}
                />
              </label>
              {pick("plan", "After high school", plans)}
            </div>
            <label>
              A goal in your own words
              <textarea
                rows={2}
                autoComplete="off"
                maxLength={120}
                placeholder="e.g. Open a bakery that hires local teens"
                value={p.goal}
                onChange={(e) => set({ ...p, goal: e.target.value })}
                aria-describedby="goal-note"
              />
            </label>
            <p id="goal-note" className="note">
              Optional. Your goal appears on Today. Matching uses your selections and quiz answers. Leave out
              private details.
            </p>
            <label>
              My first step this week
              <textarea
                rows={2}
                autoComplete="off"
                maxLength={90}
                placeholder="e.g. Price the ingredients for one batch"
                value={p.nextStep}
                onChange={(e) => set({ ...p, nextStep: e.target.value })}
                aria-describedby="step-note"
              />
            </label>
            <p id="step-note" className="note">
              Give yourself five minutes to get started. Leave blank for a suggested step.
            </p>
          </section>
          <section className="sheet stack">
            <div className="between">
              <h2>What interests you?</h2>
              <span className="note">{p.interests.length} selected</span>
            </div>
            <p className="note">
              Mix fields freely. Try combining sports with writing, or business with animal care.
            </p>
            <InterestPicker
              value={p.interests}
              change={(interests) =>
                set({ ...p, interests, focus: p.focus && interests.includes(p.focus) ? p.focus : undefined })
              }
            />
            {p.interests.length > 0 && (
              <label>
                Show this interest first
                <select
                  value={p.focus ?? ""}
                  onChange={(e) => set({ ...p, focus: p.interests.find((f) => f === e.target.value) })}
                >
                  <option value="">Use my quiz and profile</option>
                  {p.interests.map((field) => (
                    <option key={field}>{field}</option>
                  ))}
                </select>
              </label>
            )}
          </section>
          <section className="sheet stack">
            <h2>What makes you tick</h2>
            <Choices
              label="What matters to you?"
              options={values}
              value={p.values}
              change={(values) => set({ ...p, values })}
            />
            <Choices
              label="Which strengths do you enjoy using?"
              options={strengths}
              value={p.strengths}
              change={(strengths) => set({ ...p, strengths })}
            />
          </section>
          <section className="sheet stack">
            <h2>What you want to try</h2>
            <Choices
              label="Opportunity wish list"
              options={experiences}
              value={p.experiences}
              change={(experiences) => set({ ...p, experiences })}
            />
            <p className="note">These types move up in This cycle. You can still browse everything.</p>
            {pick("route", "Education or training to explore", routes)}
            <Choices
              label="What should your plan consider?"
              options={constraints}
              value={p.limits}
              change={(limits) => set({ ...p, limits })}
            />
          </section>
          <section className="sheet stack">
            <h2>School, time and budget</h2>
            <div className="pair">
              {pick("grade", "Current grade", grades)}
              <label>
                Graduation year
                <input
                  type="number"
                  required
                  min="2026"
                  max="2100"
                  value={p.year || ""}
                  onChange={(e) => set({ ...p, year: Number(e.target.value) })}
                />
              </label>
              {pick("state", "Home state", ["", ...states])}
              {pick("school", "School type", schools)}
              {pick("age", "Age range for opportunity checks", ageRanges)}
              <label>
                Annual budget in dollars (optional)
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  value={p.budget ?? ""}
                  onChange={(e) =>
                    set({ ...p, budget: e.target.value === "" ? undefined : e.target.valueAsNumber })
                  }
                />
              </label>
            </div>
            <label>
              Planning time this week (5 to 180 minutes)
              <input
                type="number"
                min={5}
                max={180}
                required
                value={p.minutes || ""}
                onChange={(e) => set({ ...p, minutes: Number(e.target.value) })}
              />
            </label>
          </section>
        </div>
        <aside ref={preview} tabIndex={-1} className="profilePreview" aria-label="Preview and save">
          <div className="profileBadge">
            <div className="profileMonogram" aria-hidden="true">
              {Array.from(p.name.trim())[0]?.toUpperCase() || "S"}
            </div>
            <div>
              <h2>{p.name.trim() || "Your plan"}</h2>
              <div>
                Grade {p.grade} {p.year ? "· Class of " + p.year : ""} {p.state && "· " + p.state}
              </div>
            </div>
          </div>
          <div className="sheet stack">
            <div>
              <div className="previewLabel">Live preview</div>
              <h3>Paths to explore</h3>
              <div aria-live="polite">
                {paths.length ? (
                  <ol>
                    {paths.map((path) => (
                      <li key={path.field}>
                        <b>{path.name}</b>
                        <div className="note">{path.reasons[0]}</div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="note">Choose interests, values or strengths to see up to three ideas here.</p>
                )}
              </div>
            </div>
            <div className="previewStep">
              <b>First step idea</b>
              <p>{p.nextStep.trim() || nextMoves[p.plan]}</p>
            </div>
            {betaSeconds ? (
              <p className="note">Use fictional details. Refreshing or ending the session clears this plan.</p>
            ) : (
              <div>
                <label className="check">
                  <input type="checkbox" checked={persist} onChange={(e) => keep(e.target.checked)} />
                  Remember this plan on this browser
                </label>
                <p className="note">
                  Only remember a plan on a private device. Anyone using this browser can read it. Even unchecked,
                  tabs may be restored. Clear planner data before leaving.
                </p>
              </div>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="row">
              <button>{fresh ? "Create my plan" : "Save profile"}</button>
              <a href={cancel}>Cancel</a>
            </div>
          </div>
        </aside>
      </form>
      {!fresh && (
        <section className="sheet">
          <h2>Local plans</h2>
          <p>Load a fictional example or clear the current plan. These actions replace your data.</p>
          <div className="row">
            {samples.map((sample) => (
              <button
                className="outline"
                key={sample.profile.name}
                onClick={() => {
                  if (confirm("Replace the current plan with this example?")) {
                    update(sample, false);
                    navigate("Today");
                  }
                }}
              >
                {sample.profile.name}, grade {sample.profile.grade}
              </button>
            ))}
          </div>
          <p>
            <a href="#Start">Start a new plan</a>
          </p>
          <button
            className="danger"
            onClick={() => {
              if (
                confirm(
                  "Erase the plan and return to the fictional sample? Exported files must be deleted separately.",
                )
              ) {
                update(samples[0], false);
                navigate("Today");
              }
            }}
          >
            Clear planner data
          </button>
        </section>
      )}
    </>
  );
}
