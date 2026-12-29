import { runnerImport } from "vite";
import { readFileSync, writeFileSync } from "node:fs";

const {
  module: { ids },
} = await runnerImport("./planner/beta-listings.ts");
const html = readFileSync("build/Stepwell.html", "utf8");
if (!html.includes("default-src 'none'; script-src")) throw Error("Missing offline policy");
writeFileSync(
  "build/beta.html",
  html
    .replace("default-src 'none'; script-src", "default-src 'none'; connect-src 'self'; script-src")
    .replace("<head>", '<head><meta name="stepwell-beta" content="active">'),
);
writeFileSync("build/beta-ids.json", JSON.stringify(ids));
