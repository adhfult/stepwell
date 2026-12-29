import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Built by predev/prebuild. The document embeds its own styles, fonts and
// client bundle, with a hash-based content policy for offline use.
export async function GET() {
  const html = await readFile(join(process.cwd(), "build/Stepwell.html"), "utf8");
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "frame-ancestors 'none'",
      "Referrer-Policy": "no-referrer",
    },
  });
}
