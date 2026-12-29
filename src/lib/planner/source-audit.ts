import type { reviewQueue } from "./cycles";

type Queue = ReturnType<typeof reviewQueue>;
const safeText = (s: string) => s.replace(/[\r\n]/g, " ").replace(/[\\|[\]<>*_]/g, "\\$&");

// Compare immutable evidence links to public default branches. A repository
// revision is a review signal even if only unrelated files changed.
export async function sourceAudit(
  sources: Record<string, string>,
  queue: Queue,
  day: string,
  lookup: (repo: string) => Promise<string>,
) {
  const results = await Promise.all(
    Object.entries(sources).map(async ([id, link]) => {
      const match = /^(https:\/\/github\.com\/[\w.-]+\/[\w.-]+)\/blob\/([0-9a-f]{40})\//.exec(link);
      if (!match) throw Error("Expected a pinned public GitHub source for " + id);
      const [, repo, pinned] = match;
      const head = await lookup(repo).catch(() => "");
      const status = !/^[0-9a-f]{40}$/.test(head)
        ? "Unavailable"
        : head === pinned
          ? "Unchanged"
          : "Updated upstream";
      const url = status === "Updated upstream" ? repo + "/compare/" + pinned + "..." + head : link;
      const count = queue.filter(({ x }) => x.source.split("+").includes(id)).length;
      return { repo, status, url, count };
    }),
  );
  const due = queue.filter((r) => r.priority === 0);
  const upcoming = queue.filter((r) => r.priority === 1);
  const lines = [
    "# Stepwell source review for " + day,
    "",
    "Check " + due.length + " listings now. Another " + upcoming.length + " need review within two weeks.",
    "The catalog has " +
      queue.filter((r) => r.status === "Confirmed open").length +
      " confirmed openings and " +
      queue.filter((r) => r.status === "Date uncertain").length +
      " uncertain dates. " +
      queue.filter((r) => r.status === "Check availability").length +
      " need availability checks. " +
      queue.filter((r) => r.x.fee === "Unverified").length +
      " records have unverified entry fees.",
    "Repository revisions cannot establish availability. Check the provider’s rules, cutoff time, fees and application status before changing a review date.",
    "",
    "Public source | Listings | Revision",
    "---|---:|---",
    ...results.map(
      (r) => "[" + safeText(r.repo.split("/").pop()!) + "](" + r.url + ") | " + r.count + " | " + r.status,
    ),
    "",
    "Listings can have more than one source.",
    "",
  ];
  for (const [title, rows] of [
    ["Check now", due],
    ["Within two weeks", upcoming],
  ] as const) {
    if (!rows.length) continue;
    lines.push(
      "## " + title,
      "",
      "Review by | Provider page | Next listed date | Status | Entry fee | Action",
      "---|---|---|---|---|---",
    );
    for (const { x, next, milestone, status, action } of rows) {
      lines.push(
        [
          next < day ? day : next,
          "[" + safeText(x.title) + "](<" + new URL(x.url).href + ">)",
          (milestone.day ? milestone.day + " · " : "") + safeText(milestone.kind),
          status,
          safeText(x.fee),
          action,
        ].join(" | "),
      );
    }
    lines.push("");
  }
  return { results, markdown: lines.join("\n") };
}
