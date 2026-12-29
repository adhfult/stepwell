// The local server, Next fallback and portable file accept the same bookmarks.
const aliases = new Map([
  ...[
    "Today",
    "Academics",
    "Programs",
    "Explore",
    "Quiz",
    "Opportunities",
    "Directory",
    "Colleges",
    "Plan",
    "Profile",
    "Start",
    "Privacy",
    "Terms",
  ].map((tab) => [tab.toLowerCase(), tab]),
  ["", "Today"],
  ["index.html", "Today"],
  ["local-planner", "Today"],
  ["gpa", "Academics"],
  ["cumulative-gpa", "Academics"],
  ["gpa-calculator", "Academics"],
  ["transcript", "Academics/transcript"],
  ["interests", "Quiz"],
  ["careers", "Explore"],
  ["scholarships", "Opportunities/funding"],
  ["internships", "Opportunities/internship"],
]);
export function plannerRoute(path) {
  return aliases.get(path.replace(/^\/|\/$/g, "").toLowerCase());
}
export function resolveView(path, hash) {
  const [page, anchor] = hash.slice(1).split("/");
  const route = page ? plannerRoute(page) : (plannerRoute(path) ?? "Today");
  const [tab, defaultAnchor] = (route ?? "Unknown").split("/");
  return { tab, anchor: anchor || defaultAnchor };
}
