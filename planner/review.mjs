// Generate a fresh queue from local public records. This never reads a student
// plan, contacts a website, changes source data or claims to verify a deadline.
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "vite";

const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
  configFile: false,
});
try {
  const load = (path) => server.ssrLoadModule("/src/lib/" + path + ".ts");
  const { matches, localDay, days, plus } = await load("planner/matches");
  const { cycles, reviewQueue } = await load("planner/cycles");
  const { blank } = await load("planner/model");
  const { FILES } = await load("scholarships/local");
  const day = process.argv[2] ?? localDay();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || plus(day, 0) !== day) throw Error("Use YYYY-MM-DD");
  const baseline = blank();
  // Review the senior cutoff and the conditional home-school window.
  // Both remain labeled and are never assigned to other cohorts here.
  baseline.profile.grade = 12;
  baseline.profile.school = "Home school";
  const rows = matches(baseline, day, true).map((x) => ({
    id: x.id,
    name: x.title,
    stage: x.laterStage ? "After high school" : "High school",
    url: x.official,
    checked: x.checked,
    date: x.date,
    detail: x.deadline,
    passed: x.expired || x.priorityPassed,
    typical: x.typical,
    commitment: x.commitment,
  }));
  for (const x of Object.values(FILES).flat()) {
    rows.push({
      id: x.id,
      name: x.name,
      stage: "Directory",
      url: x.url,
      checked: x.checked_on,
      detail: "Each award has separate terms.",
    });
  }
  const rank = (x) =>
    x.date && days(day, x.date) <= 30 ? 0 : x.passed ? 1 : x.typical ? 2 : days(x.checked, day) > 90 ? 3 : 4;
  const type = ["Within 30 days", "Passed cutoff", "Typical timing only", "Older source", "Monitor"];
  rows.sort(
    (a, b) => rank(a) - rank(b) || (a.date ?? "z").localeCompare(b.date ?? "z") || a.name.localeCompare(b.name),
  );
  const table = [
    [
      "Report day",
      "Review group",
      "Stage",
      "Listing",
      "Next recorded date",
      "Deadline context",
      "Last source check",
      "Age in days",
      "Review status",
      "Commitment",
      "Official URL",
      "Record ID",
    ],
  ];
  for (const x of rows) {
    const age = days(x.checked, day);
    table.push([
      day,
      type[rank(x)],
      x.stage,
      x.name,
      x.date,
      x.detail,
      x.checked,
      age,
      age > 365 || age < 0 ? "Archived" : age > 90 ? "Recheck source" : "Confirm current terms",
      x.commitment,
      x.url,
      x.id,
    ]);
  }
  const queue = reviewQueue(cycles, day);
  const audit = [
    [
      "Priority",
      "Review by",
      "Action",
      "Listing",
      "Opening",
      "Cutoff",
      "Event",
      "Status",
      "Source date",
      "Reviewed",
      "Fee",
      "Cost",
      "Eligibility",
      "Official URL",
      "Evidence",
      "ID",
    ],
  ];
  for (const { x, status, next, priority, action } of queue) {
    audit.push([
      ["Check now", "Within two weeks", "Monitor", "Ended"][priority],
      priority === 3 ? "" : priority === 0 ? day : next,
      action,
      x.title,
      x.opens,
      x.deadline,
      x.event,
      status,
      x.sourceDate,
      x.checked,
      x.fee,
      x.cost,
      x.eligibility,
      x.url,
      x.evidence.join(" "),
      x.id,
    ]);
    table.push([
      day,
      "Cycle review",
      x.type,
      x.title,
      x.deadline && x.deadline >= day ? x.deadline : "",
      x.deadline ? "Listed deadline " + x.deadline : "Event starts " + x.event + " · No deadline supplied",
      x.checked,
      days(x.checked, day),
      status,
      x.eligibility,
      x.url,
      x.id,
    ]);
  }
  const cell = (value) => {
    const text = String(value ?? "");
    return '"' + (/^[\s]*[=+@-]/.test(text) ? "'" : "") + text.replaceAll('"', '""') + '"';
  };
  await mkdir("build", { recursive: true });
  for (const [name, records] of [
    ["Stepwell-review", table],
    ["Stepwell-dates-review", audit],
  ]) {
    await writeFile(
      "build/" + name + ".csv",
      "\ufeff" + records.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n",
    );
  }
  console.log(
    queue.filter((row) => row.priority === 0).length +
      " dated listings need review now. See build/Stepwell-dates-review.csv.",
  );
  console.log(
    `Review queue for ${day} • ${rows.length + cycles.length} sources • ${rows.filter((x) => x.stage === "High school" && rank(x) === 0).length} high school dates within 30 days. See build/Stepwell-review.csv.`,
  );
} finally {
  await server.close();
}
