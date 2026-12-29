import { plannerRoute } from "./routes.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { pathToFileURL } from "node:url";

const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
};
export function start(port = 4174) {
  const server = createServer(async (req, res) => {
    const url = req.url;
    const allowed = ["127.0.0.1", "localhost"].map((host) => host + ":" + server.address().port);
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    );
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    if (!allowed.includes(req.headers.host) || !["GET", "HEAD"].includes(req.method))
      return res.writeHead(403).end();
    const requestPath = url.split("?")[0];
    const path = plannerRoute(requestPath) ? "/index.html" : requestPath;
    if (path !== "/index.html" && !/^\/assets\/[\w-]+\.(css|js|woff2|svg)$/.test(path))
      return res.writeHead(404).end();
    try {
      const body = await readFile(new URL("../build/planner" + path, import.meta.url));
      res.writeHead(200, { "Content-Type": types[extname(path)] }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return server.listen(port, "127.0.0.1");
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  start().once("listening", () => console.log("Stepwell local planner on http://127.0.0.1:4174"));
