export const sample = {
  name: "Jordan",
  grade: "11",
  year: 2028,
  state: "IL",
  school: "Public",
  interest: "STEM + Business",
  goal: "Four-year degree",
  constraint: "Flexible",
  answers: [0, 1, 2],
  target: 3.6,
  remaining: 3,
  done: {},
  courses: [
    ["Algebra II", "A", "Honors"],
    ["Biology", "B", "AP"],
    ["English", "B", "Standard"],
    ["Economics", "A", "Standard"],
    ["Computer Science", "A", "AP"],
    ["US History", "B", "Standard"],
  ].map(([name, grade, level]) => ({ name, grade, level, credit: 1 })),
};
export const paths = [
  "Data analytics",
  "Entrepreneurship",
  "Software engineering",
  "Health science",
  "Communication",
];
export const questions = [
  [
    "Which project would you pick?",
    "Find trends in sports stats",
    "Launch a school store",
    "Build a game",
    "Study sleep habits",
    "Record a podcast",
  ],
  [
    "What role feels natural?",
    "Check the numbers",
    "Lead the team",
    "Fix technical issues",
    "Support people",
    "Present ideas",
  ],
  [
    "What would you try next?",
    "Chart local transit use",
    "Pitch a product",
    "Code a website",
    "Shadow a nurse",
    "Design a campaign",
  ],
];
const topics = {
  "STEM + Business": [0, 1, 2],
  STEM: [2, 0, 3],
  Business: [1, 0, 4],
  Health: [3, 0, 4],
  Arts: [4, 1, 2],
};
export function rank(p) {
  return paths
    .map((name, i) => {
      const evidence = p.answers.flatMap((a, j) =>
        a === i ? [questions[j][i + 1]] : [],
      );
      const affinity = topics[p.interest].includes(i);
      return {
        name,
        i,
        reason: evidence.length
          ? "You chose “" + evidence.join("” and “") + "”."
          : affinity
            ? "Related to your " + p.interest + " interests."
            : "A different direction to try alongside your first choice.",
        score: evidence.length * 3 + Number(affinity),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
export const goals = ["Four-year degree", "Two-year degree", "Short training"];
const programs = [
  ["Statistics", "Data analysis"],
  ["Business administration", "Small business management"],
  ["Computer science", "Web development"],
  ["Public health", "Health information technology"],
  ["Communications", "Digital media"],
];
export function matches(p) {
  return rank(p).map(({ name, i }) => {
    const route = goals.indexOf(p.goal);
    const field = programs[i][route === 0 ? 0 : 1];
    return {
      title: field + " · " + ["Bachelor’s", "Associate", "Certificate"][route],
      reason:
        "Explore " +
        name.toLowerCase() +
        " through a " +
        p.goal.toLowerCase() +
        " route.",
      tip: {
        Flexible: "Compare course lists and total costs.",
        Local:
          "Look for a campus within commuting distance in " + p.state + ".",
        Budget: "Check net price after aid.",
        Time: "Ask about evening and part-time options.",
      }[p.constraint],
    };
  });
}
export function opportunities(p, records, gpa, today) {
  const science = rank(p).some((x) => [0, 2, 3].includes(x.i));
  return records
    .filter((x) => {
      if (x.deadline.date && x.deadline.date < today) return false;
      if (x.rules)
        return p.grade === "12" && (gpa === null || gpa >= x.rules.min_gpa);
      if (x.id === "us-fermilab-prism")
        return science && p.state === "IL" && [2027, 2028].includes(p.year);
      if (x.id === "us-afrl-scholars")
        return science && +p.grade >= 11 && p.constraint !== "Time";
      return true;
    })
    .sort((a, b) =>
      (a.deadline.date || "z").localeCompare(b.deadline.date || "z"),
    )
    .slice(0, 3);
}
