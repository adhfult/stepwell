import { nextMoves } from "./aspirations";
import { subjectProgress } from "./requirements";
import { calculate, fmt } from "./academic";
import { matches, monday, days, plus } from "./matches";
import type { Student, Outcome } from "./model";
import { rank, matchPrograms } from "./paths";

export type Destination = "Academics" | "Explore" | "Programs" | "Opportunities" | "Profile";
type Task = {
  id: string;
  title: string;
  why: string;
  to: Destination;
  minutes: number;
  priority: number;
  deadline?: string;
  providerDate?: { milestone: string; checked: string };
  anchor?: string;
};
function canSnooze(task: Task, today: string) {
  return !task.deadline || task.deadline >= plus(monday(today), 7);
}
export function candidates(s: Student, today: string) {
  const a = calculate(s.book),
    p = s.profile;
  const tasks: Task[] = [];
  const top = rank(s)[0];
  if (p.nextStep || p.plan !== "Still exploring" || p.goal) {
    tasks.push({
      id: p.nextStep ? "personal-step" : "direction-" + p.plan,
      title: p.nextStep || nextMoves[p.plan],
      why: p.nextStep
        ? "You chose this step. Spend five minutes getting started."
        : "From your profile · " + (p.plan === "Still exploring" ? "Your personal goal" : p.plan),
      minutes: 5,
      priority: p.nextStep ? 97 : 86,
      to: "Profile",
      anchor: "ambitions",
    });
  }
  const gaps = subjectProgress(s.book).rows.filter((x) => x.remaining !== null && x.remaining > 0);
  for (const { subject, remaining } of gaps)
    tasks.push({
      id: "subject-" + subject.id + "-" + subject.name + "-" + remaining,
      title: "Review " + subject.name + " credits",
      why:
        "Your assigned classes leave " +
        remaining +
        " credits to plan under the school rules you entered. Check unassigned courses and ask your counselor which classes count.",
      priority: 89,
      to: "Academics",
      anchor: "subject-heading",
      minutes: 10,
    });
  if (!a.graded)
    tasks.push({
      id: "grades",
      title: "Enter one finished class",
      why: "A final grade and its credits give you a starting GPA.",
      anchor: "transcript",
      to: "Academics",
      minutes: 5,
      priority: 95,
    });
  if (!a.planned)
    tasks.push({
      id: "plan",
      title: "Add your next classes",
      anchor: "planned",
      why: "See which grades would bring you to your target.",
      to: "Academics",
      minutes: 10,
      priority: 60,
    });
  else {
    const unreachable = a.result?.kind === "unreachable";
    const overload = s.book.weeklyLimit > 0 && a.periods.some((t) => t.load > s.book.weeklyLimit);
    const course =
      s.book.courses.find((c) => !c.grade && c.estimate !== "A" && c.estimate !== "A+") ??
      s.book.courses.find((c) => !c.grade);
    tasks.push({
      id:
        "goal-" +
        s.book.scale +
        s.book.target +
        "-" +
        [course?.name, course?.year, course?.term, overload, unreachable].join("-"),
      title: overload
        ? "Check your course load"
        : unreachable
          ? "Revisit your GPA goal"
          : "Try a grade change in " + course?.name,
      why: overload
        ? "Your estimated study hours exceed your limit. Compare a lighter term."
        : unreachable
          ? "Even straight A grades would fall short. Try adjusting your target."
          : `Your forecast is ${fmt(a.projected)} against a ${fmt(s.book.target)} ${s.book.scale} goal. Compare one scenario.`,
      to: "Academics",
      minutes: 10,
      anchor: unreachable ? "goal" : "planned",
      priority: unreachable || overload ? 96 : 80,
    });
  }
  if (!s.answers.some((x) => x >= 0))
    tasks.push({
      id: "quiz",
      title: "Try the interest quiz",
      why: "Choose a few scenarios to find three directions you could explore.",
      to: "Explore",
      minutes: 5,
      priority: 94,
    });
  if (top.score)
    tasks.push({
      id: "try-" + top.field,
      title: top.trial,
      why: "Test your interest in " + top.name.toLowerCase() + " before choosing a course.",
      to: "Explore",
      minutes: 15,
      priority: 71,
    });
  const programs = matchPrograms(s);
  const selected = programs.filter((x) => s.saved.includes(x.id));
  const program = selected[0] ?? programs.find((x) => x.recommended);
  for (const option of selected.length ? selected : program ? [program] : []) {
    tasks.push({
      id: option.id,
      title: "Check " + option.title + " requirements",
      why:
        (option.reasons.join(". ") || "Saved to your plan") +
        ". Look up prerequisites and note one question for a counselor.",
      minutes: 10,
      priority: s.saved.includes(option.id) ? 87 : 68,
      to: "Programs",
      anchor: option.id,
    });
  }
  if ((p.limits.includes("Lower costs") || p.budget !== undefined) && program && !s.prices[program.id])
    tasks.push({
      id: "cost-" + program.id,
      title: "Find a net price estimate",
      why: "Compare aid and remaining costs at " + program.school + " before deciding.",
      to: "Programs",
      anchor: program.id,
      minutes: 15,
      priority: 65,
    });
  for (const o of matches(s, today).filter((o) => o.active)) {
    if (o.recentlyChecked && (!o.date || days(today, o.date) > 7)) continue;
    const urgency = o.date ? Math.max(0, 32 - days(today, o.date)) : 0;
    tasks.push({
      id: o.id,
      title: "Verify " + o.title,
      why:
        (o.recentlyChecked ? "The date is approaching. " : o.stale ? "This record needs a fresh check. " : "") +
        (o.commitment ? o.commitment + " " : "") +
        o.fit[0] +
        ". Confirm the deadline, fees and eligibility on the sponsor’s page.",
      to: "Opportunities",
      minutes: 10,
      priority: 50 + Math.min(15, o.score - 50) + urgency + (s.saved.includes(o.id) ? 20 : 0) - (o.stale ? 5 : 0),
      deadline: o.date,
      providerDate: o.milestone ? { milestone: o.milestone, checked: o.checked } : undefined,
      anchor: o.id,
    });
  }
  tasks.push({
    id: "limits",
    title: "Set a time budget",
    why: "Check how much time you can spare after school this week.",
    to: "Profile",
    minutes: 5,
    priority: 15,
  });
  return tasks;
}
export function weekly(s: Student, today: string, tasks = candidates(s, today)) {
  const start = monday(today);
  const queue = [...tasks];
  const event = (id: string) => s.events.find((e) => e.id === id);
  const weight = (t: Task) => {
    const e = event(t.id);
    if (!e) return t.priority;
    if (e.result === "dismiss") return -1;
    // Ignore older saved snoozes that would hide a date until after it passes.
    if (e.result === "later" && e.day >= start && !canSnooze(t, today)) return t.priority;
    if (e.day >= start) return e.result === "done" ? 1000 : -1;
    if (e.result === "later" && e.day >= plus(start, -7)) return t.priority + 50;
    if (e.result === "done") return days(e.day, today) < 28 ? -1 : t.priority - 20;
    return t.priority;
  };
  const result: (Task & { done: boolean; due: string; canSnooze: boolean })[] = [];
  let left = s.profile.minutes;
  for (const item of queue.sort((a, b) => weight(b) - weight(a))) {
    if (result.length === 3) break;
    if (weight(item) < 0 || item.minutes > left || result.some((r) => r.to === item.to)) continue;
    const done = event(item.id)?.result === "done" && event(item.id)!.day >= start;
    const suggested = plus(start, Math.max(days(start, today), [1, 3, 6][result.length]));
    const due = item.deadline && item.deadline < suggested ? item.deadline : suggested;
    result.push({ ...item, done, due, canSnooze: canSnooze(item, today) });
    left -= item.minutes;
  }
  return result;
}
export function record(s: Student, id: string, result: Outcome | null, day: string) {
  if (result === "later") {
    const task = candidates(s, day).find((item) => item.id === id);
    if (!task || !canSnooze(task, day)) return s;
  }
  const rest = s.events.filter((e) => e.id !== id);
  return { ...s, events: result ? [{ id, result, day }, ...rest].slice(0, 500) : rest };
}
