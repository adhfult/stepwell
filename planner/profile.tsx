import { useState } from "react";
import {
  blank,
  profile,
  fields,
  routes,
  states,
  schools,
  grades,
  constraints,
  samples,
  type Profile,
} from "../src/lib/planner/model";
import { Choices, Title, navigate, type Props } from "./ui";

export function ProfileForm({ s, update, fresh, remember }: Props & { fresh: boolean; remember: boolean }) {
  const [p, set] = useState<Profile>(() => (fresh ? blank().profile : s.profile));
  const [error, warn] = useState("");
  const [persist, keep] = useState(fresh ? false : remember);
  function pick<T extends keyof Profile>(key: T, title: string, options: readonly (string | number)[]) {
    return (
      <label>
        {title}
        <select
          value={String(p[key])}
          onChange={(e) => {
            const v = e.target.value;
            if (key === "grade") set({ ...p, grade: +v, year: p.year + p.grade - Number(v) });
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
    <div className="reading">
      <Title description="Start with a few choices. You can leave the rest for later.">
        {fresh ? "Make your own plan" : "Your profile"}
      </Title>
      <form
        className="sheet stack"
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = profile.safeParse(p);
          if (!parsed.success) {
            warn("Check your graduation year and weekly time budget.");
            return;
          }
          if (fresh && !s.demo && !confirm("Replace your existing plan on this device?")) return;
          update({ ...(fresh ? blank() : s), profile: parsed.data }, persist);
          navigate("Today");
        }}
      >
        <div className="pair">
          <label>
            Nickname (optional)
            <input
              autoComplete="off"
              maxLength={28}
              placeholder="Leave blank for privacy"
              value={p.name}
              onChange={(e) => set({ ...p, name: e.target.value })}
            />
          </label>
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
        </div>
        <Choices
          label="What interests you?"
          options={fields}
          value={p.interests}
          change={(interests) => set({ ...p, interests })}
        />
        {pick("route", "Which route would you like to explore?", routes)}
        <Choices
          label="What should your plan consider?"
          options={constraints}
          value={p.limits}
          change={(limits) => set({ ...p, limits })}
        />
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
        <details open={!fresh}>
          <summary>Budget, school, strengths and age range</summary>
          <div className="stack">
            <label>
              Annual budget in dollars (optional)
              <input
                type="number"
                min={0}
                max={1000000}
                value={p.budget ?? ""}
                onChange={(e) => set({ ...p, budget: e.target.value === "" ? undefined : e.target.valueAsNumber })}
              />
            </label>
            {pick("school", "School type", schools)}
            {pick("strength", "Something you enjoy doing well", profile.shape.strength.options)}
            {pick("age", "Age range for opportunity checks", profile.shape.age.options)}
          </div>
        </details>
        <label className="check">
          <input type="checkbox" checked={persist} onChange={(e) => keep(e.target.checked)} />
          Remember this plan on this browser
        </label>
        <p className="note">
          Leave unchecked on a shared device. Your plan lasts for this tab session by default. Saved plans include
          grades and can be read by anyone using this browser profile.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button>{fresh ? "Create my plan" : "Save profile"}</button>
          <a href="#Today">Cancel</a>
        </div>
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
              if (confirm("Erase your planner data from this browser and return to the demo?")) {
                update(samples[0], false);
                navigate("Today");
              }
            }}
          >
            Clear planner data
          </button>
        </section>
      )}
    </div>
  );
}
