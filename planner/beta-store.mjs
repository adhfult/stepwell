import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";

export function openReports(dir) {
  if (!dir || !isAbsolute(dir)) throw Error("Set BETA_DATA_DIR to an absolute private volume path");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(dir, "feedback.sqlite"));
  db.exec(`PRAGMA busy_timeout = 2000;
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS counts (
      day TEXT, area TEXT, issue TEXT, listing TEXT, total INTEGER,
      PRIMARY KEY(day,area,issue,listing)
    ) WITHOUT ROWID;`);
  const increment = db.prepare(`INSERT INTO counts VALUES(date('now'),?,?,?,1)
    ON CONFLICT(day,area,issue,listing) DO UPDATE SET total=total+1`);
  const prune = () => db.exec("DELETE FROM counts WHERE day < date('now','-29 days')");
  prune();
  return {
    add: ({ area, issue, listing }) => increment.run(area, issue, listing),
    prune,
    read: () => db.prepare("SELECT * FROM counts ORDER BY day DESC, total DESC").all(),
    clear: () => db.exec("DELETE FROM counts"),
    close: () => db.close(),
  };
}

// Operator access uses the host's filesystem permissions. No public report endpoint.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const reports = openReports(process.env.BETA_DATA_DIR);
  if (process.argv[2] === "--delete-all") reports.clear();
  else console.log(JSON.stringify(reports.read(), null, 2));
  reports.close();
}
