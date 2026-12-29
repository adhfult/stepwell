// Package only the Vite client. Never read a browser profile, environment file or credentials.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const read = (file) => readFileSync(file, "utf8");
const asset = (path) => {
  if (!/^\/assets\/[\w-]+\.(svg|woff2|css|js)$/.test(path)) throw Error("Unexpected asset: " + path);
  return "build/planner" + path;
};
function embed(path) {
  const mime = path.endsWith(".svg") ? "image/svg+xml" : "font/woff2";
  return "data:" + mime + ";base64," + readFileSync(asset(path)).toString("base64");
}
const hash = (text) => "'sha256-" + createHash("sha256").update(text).digest("base64") + "'";
const template = read("build/planner/index.html");
const script = read(asset(template.match(/src="([^"]+\.js)"/)[1]));
const style = read(asset(template.match(/href="([^"]+\.css)"/)[1])).replace(
  /url\((\/assets\/[^)]+)\)/g,
  (_, path) => "url(" + embed(path) + ")",
);
if (/<\/script/i.test(script) || /<\/style/i.test(style)) throw Error("Cannot inline this build");
const csp = `default-src 'none'; script-src ${hash(script)}; style-src ${hash(style)}; font-src data:; img-src data:; base-uri 'none'; form-action 'none'`;
const notices = [
  "LICENSE",
  "data/colleges/LICENSE",
  ...[
    "react",
    "react-dom",
    "scheduler",
    "csv-parse",
    "zod",
    "@fontsource-variable/bricolage-grotesque",
    "@fontsource-variable/atkinson-hyperlegible-next",
  ].map((name) => "node_modules/" + name + "/LICENSE"),
]
  .map((path) => path + "\n" + read(path))
  .join("\n")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;");
const html = template
  .replace(
    "<head>",
    `<head><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="referrer" content="no-referrer">`,
  )
  .replace(/href="(\/assets\/[^"]+\.svg)"/, (_, path) => 'href="' + embed(path) + '"')
  .replace(/<script [^>]+><\/script>/, () => `<script type="module">${script}</script>`)
  .replace(/<link rel="stylesheet" [^>]+>/, () => `<style>${style}</style>`)
  .replace("</body>", () => `<pre hidden>${notices}</pre></body>`);
writeFileSync("build/Stepwell.html", html);
