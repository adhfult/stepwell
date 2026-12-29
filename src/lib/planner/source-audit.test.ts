import { it, expect } from "vitest";
import { sourceAudit } from "./source-audit";
import { cycles, reviewQueue } from "./cycles";

const day = "2026-12-29";
const ref = "a".repeat(40);
const repo = "https://github.com/example/project";
const snapshot = repo + "/blob/" + ref + "/data.csv";

it("distinguishes a changed revision from a failed check without updating listings", async () => {
  const x = { ...cycles[0], deadline: "2027-01-08", source: "cs+ny" as const };
  const queue = reviewQueue([x], day);
  const before = structuredClone(queue);
  const report = await sourceAudit(
    {
      cs: snapshot,
      ny: snapshot.replace("project", "other"),
      research: snapshot.replace("project", "down"),
      cocoa: snapshot.replace("project", "empty"),
    },
    queue,
    day,
    async (url) => {
      if (url === repo) return ref;
      if (url.endsWith("other")) return "b".repeat(40);
      if (url.endsWith("empty")) return "";
      throw Error("No network");
    },
  );
  expect(report.results.map((r) => r.status)).toEqual([
    "Unchanged",
    "Updated upstream",
    "Unavailable",
    "Unavailable",
  ]);
  expect(report.results.map((r) => r.count)).toEqual([1, 1, 0, 0]);
  expect(report.markdown).toContain("/compare/" + ref + "..." + "b".repeat(40));
  expect(report.markdown).toContain(x.url);
  expect(report.markdown).toContain("Entry fee");
  expect(report.markdown).toContain(x.fee);
  expect(queue).toEqual(before);
});

it("refuses to look up a listing URL or a floating reference", async () => {
  for (const url of [snapshot.replace("github.com", "other.test"), snapshot.replace(ref, "main")]) {
    await expect(sourceAudit({ cs: url }, [], day, async () => ref)).rejects.toThrow("pinned public GitHub");
  }
});
