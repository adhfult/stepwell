import { schoolYear } from "./labels";

type Review = {
  id: string;
  title: string;
  kind: "scholarship" | "program" | "college" | "internship" | "ap";
  reviewed_on: string | null;
  deadline: string | null;
  fee?: number | null;
};
type Step = {
  id: string;
  title: string;
  done: boolean;
  done_on: string | null;
  due_on: string | null;
  academic_year: number | null;
};

export type WeeklyPlan = { items: Step[]; reviews: Review[] };
export type WeeklyAction = {
  id: string;
  source: "item" | "review";
  title: string;
  detail: string;
  date: string | null;
  done: boolean;
};

export function monday(today: string) {
  const day = new Date(today + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

function nextStep(save: Review) {
  switch (save.kind) {
    case "scholarship":
      return save.fee == null
        ? "Check the application fee and deadline with the sponsor."
        : save.fee > 0
          ? "Verify the fee and ask about a waiver before paying."
          : "Check eligibility and note the first required document.";
    case "program":
      return "Check the prerequisites and the next opening.";
    case "internship":
      return "Check the closing date and required skills.";
    case "college":
      return "Find one program and check its estimated cost.";
    case "ap":
      return "Ask your counselor about prerequisites and workload.";
  }
}

// Callers supply an Eastern calendar day, just like the deadlines on My plan.
// Keep completions in their slots through Sunday, even if the plan gains new saves.
export function weeklyActions(plan: WeeklyPlan, today: string): WeeklyAction[] {
  const start = monday(today);
  const thisWeek = (day: string | null) => day !== null && day >= start && day <= today;
  const candidates: WeeklyAction[] = [];
  const lastReview = new Map<string, string>();
  for (const item of plan.items) {
    if (item.done && !thisWeek(item.done_on)) continue;
    if (!item.due_on && item.academic_year && item.academic_year > schoolYear(today)) continue;
    candidates.push({
      source: "item",
      id: item.id,
      title: item.title,
      date: item.due_on,
      done: item.done,
      detail: "Your plan step",
    });
  }
  for (const save of plan.reviews) {
    const done = thisWeek(save.reviewed_on);
    if (!done && save.deadline && save.deadline < today) continue;
    // Give equally urgent, never-reviewed saves a turn next week.
    if (!done && save.reviewed_on) lastReview.set(save.id, save.reviewed_on);
    candidates.push({
      source: "review",
      id: save.id,
      title: save.title,
      date: save.deadline,
      done,
      detail: nextStep(save),
    });
  }
  return candidates
    .sort(
      (a, b) =>
        Number(b.done) - Number(a.done) ||
        (a.date ?? "9999-12-31").localeCompare(b.date ?? "9999-12-31") ||
        Number(a.source === "review") - Number(b.source === "review") ||
        (lastReview.get(a.id) ?? "").localeCompare(lastReview.get(b.id) ?? "") ||
        a.id.localeCompare(b.id),
    )
    .slice(0, 3);
}
