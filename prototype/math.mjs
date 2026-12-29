export const bonuses = { Standard: 0, Honors: 0.5, AP: 1, IB: 1, Dual: 1 };
export const letters = ["F", "D", "C", "B", "A"];
export function summarize(courses) {
  let credits = 0,
    points = 0,
    weighted = 0;
  for (const { grade, level, credit } of courses) {
    const value = letters.indexOf(grade);
    if (
      value < 0 ||
      !(credit > 0) ||
      !Number.isFinite(credit) ||
      !Object.hasOwn(bonuses, level)
    )
      throw RangeError("Invalid course");
    credits += credit;
    points += value * credit;
    weighted += (value + (value ? bonuses[level] : 0)) * credit;
  }
  return {
    credits,
    points,
    gpa: credits ? points / credits : null,
    weighted: credits ? weighted / credits : null,
  };
}
export function solve({ points, credits }, target, remaining) {
  if (
    !(remaining > 0 && Number.isFinite(remaining) && target >= 0 && target <= 4)
  )
    throw RangeError("Invalid goal");
  const required = (target * (credits + remaining) - points) / remaining;
  return {
    required: Math.max(0, required),
    letter: letters[Math.max(0, Math.ceil(required - 1e-10))] ?? null,
  };
}
