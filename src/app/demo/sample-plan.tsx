"use client";

import { useState } from "react";
import { FeeFlag } from "@/components/fee-flag";
import { WeeklyActions } from "@/components/weekly-actions";
import { weeklyActions, type WeeklyPlan } from "@/lib/plan/weekly";

// Mirrors the local seed without signing in, creating Auth users or using real awards.
const awards = [
  { id: "zz-demo-data", title: "Demo Data Science Award", fee: null },
  { id: "zz-demo-business", title: "Demo Business Grant", fee: 0 },
  { id: "zz-demo-engineering", title: "Demo Engineering Prize", fee: 1250 },
];
const today = "2027-01-05";
const seed: WeeklyPlan = {
  items: [
    {
      id: "practice",
      title: "Ask a teacher about the robotics club",
      due_on: "2027-01-08",
      academic_year: 2026,
      done: false,
      done_on: null,
    },
  ],
  reviews: awards.map((a) => ({ ...a, kind: "scholarship", reviewed_on: null, deadline: null })),
};

export function DemoPlan() {
  const [plan, setPlan] = useState(seed);
  function change(form: FormData) {
    const id = form.get("id");
    const done = form.get("intent") === "done";
    const day = done ? today : null;
    setPlan((previous) => ({
      items: previous.items.map((a) => (a.id === id ? { ...a, done, done_on: day } : a)),
      reviews: previous.reviews.map((a) => (a.id === id ? { ...a, reviewed_on: day } : a)),
    }));
  }
  return (
    <div className="grid items-start gap-8 lg:grid-cols-2">
      <WeeklyActions actions={weeklyActions(plan, today)} onChange={change} />
      <section aria-labelledby="demo-awards" className="border-t-4 border-highlight bg-surface p-6">
        <h2 className="font-heading text-xl font-bold" id="demo-awards">
          Saved scholarships
        </h2>
        <p className="mt-2 text-sm text-muted">Sample week of January 4, 2027 · Application fees in USD</p>
        <ul className="mt-4 divide-y divide-border-subtle">
          {awards.map((a) => (
            <li key={a.id} className="py-4">
              <h3 className="font-bold">{a.title}</h3>
              <FeeFlag cents={a.fee} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
