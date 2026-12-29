import { type ReactNode } from "react";
import type { Student } from "../src/lib/planner/model";

export type Props = { s: Student; update: (next: Student, persist?: boolean) => void; today: string };
export function Title({ children, description }: { children: ReactNode; description: string }) {
  return (
    <div className="pageTitle">
      <h1>{children}</h1>
      <p>{description}</p>
    </div>
  );
}
export function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr"> (opens in a new tab)</span>
    </a>
  );
}
export function Save({ id, s, update }: Props & { id: string }) {
  const on = s.saved.includes(id);
  return (
    <button
      type="button"
      className="outline save"
      aria-pressed={on}
      onClick={() => update({ ...s, saved: on ? s.saved.filter((x) => x !== id) : [...s.saved, id] })}
    >
      <svg
        width="16"
        height="20"
        viewBox="0 0 16 20"
        fill={on ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <path d="M2 2H14V18L8 14L2 18Z" />
      </svg>
      {on ? "Saved" : "Save"}
    </button>
  );
}
export function Choices<T extends string>({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: readonly T[];
  value: T[];
  change: (value: T[]) => void;
}) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="row">
        {options.map((x) => (
          <label className="choice" key={x}>
            <input
              type="checkbox"
              checked={value.includes(x)}
              onChange={(e) => change(e.target.checked ? [...value, x] : value.filter((item) => item !== x))}
            />
            {x}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function Filter({
  items,
  choose,
  current,
}: {
  items: string[];
  current: string;
  choose: (x: string) => void;
}) {
  return (
    <div className="row filters">
      {items.map((x) => (
        <button
          key={x}
          className="outline"
          aria-pressed={x === current}
          onClick={() => {
            choose(x);
          }}
        >
          {x}
        </button>
      ))}
    </div>
  );
}

export function navigate(page: "Today" | "Explore") {
  window.location.hash = page;
}
