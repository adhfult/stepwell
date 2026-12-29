// Generate a fresh queue from local public records. The optional --sources and --providers modes make network requests.
// No mode reads student plans or changes catalog data.
import { appendFile, mkdir, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createServer } from "vite";

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  appType: "custom",
  configFile: false,
});
try {
  const load = (path) => server.ssrLoadModule("/src/lib/" + path + ".ts");
  const { matches, localDay, days, plus } = await load("planner/matches");
  const { cycles, sources, reviewQueue } = await load("planner/cycles");
  const { blank } = await load("planner/model");
  const { FILES } = await load("scholarships/local");
  const withSources = process.argv[2] === "--sources";
  const providers = process.argv[2] === "--providers";
  const day = providers
    ? new Date().toISOString().slice(0, 10)
    : (process.argv[withSources ? 3 : 2] ?? localDay());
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
      "Next date",
      "Date type",
      "Opening",
      "Earlier date",
      "Earlier cutoff type",
      "Financial aid cutoff",
      "Cutoff type",
      "Cutoff",
      "Event",
      "Status",
      "Source date",
      "Reviewed",
      "Fee",
      "Fee review note",
      "Cost",
      "Eligibility",
      "Official URL",
      "Evidence",
      "ID",
    ],
  ];
  for (const { x, status, next, priority, action, milestone } of queue) {
    audit.push([
      ["Check now", "Within two weeks", "Monitor", "Ended"][priority],
      priority === 3 ? "" : priority === 0 ? day : next,
      action,
      x.title,
      priority === 3 ? "" : milestone.day,
      priority === 3 ? "" : milestone.kind,
      x.opens,
      x.earlyDate,
      x.earlyKind,
      x.aidDate,
      x.deadlineKind || (x.deadline ? "Deadline" : ""),
      x.deadline,
      x.event,
      status,
      x.sourceDate,
      x.checked,
      x.fee,
      x.feeNote,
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
      priority === 3 ? "" : milestone.day,
      status === "Unavailable"
        ? "No verified deadline"
        : [
            x.earlyDate && x.earlyKind + " " + x.earlyDate,
            x.aidDate && "Financial aid " + x.aidDate,
            x.deadline
              ? (x.deadlineKind || "Listed deadline") + " " + x.deadline
              : "Event starts " + x.event + " · No deadline supplied",
          ]
            .filter(Boolean)
            .join(" · "),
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
  if (providers) {
    const { providerAudit } = await load("planner/provider-audit");
    const report = await providerAudit(cycles, day, {
      daily: process.argv.includes("--daily"),
      contact: process.env.IMPORT_CONTACT,
    });
    await writeFile("build/Stepwell-providers.md", report.markdown);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, report.markdown);
    console.log(report.markdown.split("\n")[2], "See build/Stepwell-providers.md.");
    if (report.failed) process.exitCode = 1;
  }
  if (withSources) {
    const { sourceAudit } = await load("planner/source-audit");
    const git = promisify(execFile);
    const report = await sourceAudit(sources, queue, day, async (repo) => {
      const { stdout } = await git("git", ["ls-remote", "--exit-code", repo + ".git", "HEAD"], {
        timeout: 15000,
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
      });
      return stdout.split(/\s/)[0];
    });
    await writeFile("build/Stepwell-freshness.md", report.markdown);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, report.markdown);
    for (const row of report.results) console.log(row.repo, row.status);
    if (report.results.some((row) => row.status !== "Unchanged")) process.exitCode = 1;
  }
} finally {
  await server.close();
}
