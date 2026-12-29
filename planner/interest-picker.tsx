import { fields, type Field } from "../src/lib/planner/model";

const icons: Record<Field, string> = {
  "Data & analytics": "M3 3v18h18M7 16v-4m5 4V6m5 10V9",
  Business: "M3 7h18v13H3zM8 7V4h8v3M3 12l9 2 9-2M12 12v4",
  Engineering: "M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18",
  Health: "M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5zM5 12h4l2-3 2 6 2-3h4",
  Design: "M4 20l1-5L17 3l4 4L9 19zM14 6l4 4M5 15l4 4",
  "Skilled trades": "M20 4l-4 4-2-2 4-4a6 6 0 0 0-8 7L3 16a3 3 0 0 0 5 5l7-7a6 6 0 0 0 5-10Z",
  Education: "m2 8 10-5 10 5-10 5zM6 10v6q6 5 12 0v-6M22 8v9",
  "Law & policy": "M12 3v17m-5 0h10M4 7l16-2M5 7l-3 7q3 3 6 0zM19 5l-3 7q3 3 6 0z",
  Psychology: "M9 21V17a8 8 0 1 1 10-8l3 5h-3v4h-4v3M9 10a3 3 0 1 1 4 2v2",
  Environment: "M4 18Q2 5 21 3q0 18-17 15Zm-2 4 13-13",
  "Music & performing arts":
    "M9 17V5l12-2v12M9 9l12-2M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  "Writing & media": "M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1zM12 6v15",
  "Sports & fitness": "M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v6m-4 0h8",
  "Food & hospitality": "M3 3v5q0 5 4 5t4-5V3M7 3v18M20 3q-6 2-5 11h5zm0 0v18",
  "Agriculture & animals": "M12 10c-3 0-9 7-6 10 2 2 4 0 6 0s4 2 6 0c3-3-3-10-6-10ZM3 8v3M8 3v3m8-3v3m5 2v3",
  "Science & research": "M8 3h8M10 3v6L4 19q-1 2 1 2h14q2 0 1-2L14 9V3M7 14h10",
  "Public service":
    "M12 14a4 4 0 1 0 0-8 4 4 0 1 0 0 8ZM6 21q0-5 6-5t6 5M5 5a3 3 0 1 0 0 6M19 5a3 3 0 1 1 0 6M5 14q-3 0-3 4m17-4q3 0 3 4",
  Architecture: "M2 21h20M4 21V8l9-5v18m0-12 7 3v9M8 10h1m-1 4h1m-1 4h1m7-3h1m-1 3h1",
};
export function InterestPicker({ value, change }: { value: Field[]; change: (v: Field[]) => void }) {
  return (
    <fieldset>
      <legend className="sr">What interests you?</legend>
      <div className="interestTiles">
        {fields.map((field) => (
          <label key={field}>
            <input
              type="checkbox"
              checked={value.includes(field)}
              onChange={(e) => change(e.target.checked ? [...value, field] : value.filter((f) => f !== field))}
            />
            <svg
              aria-hidden="true"
              width="25"
              height="25"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={icons[field]} />
            </svg>
            {field}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
