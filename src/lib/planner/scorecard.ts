import { parse } from "csv-parse/browser/esm";
import { schoolDirectory } from "./colleges";

// Institution-level bulk file, not the field-of-study release. The release
// can mix reporting years. Never interpret an unavailable statistic as zero.
const indicators = ["TUITIONFEE_IN", "TUITIONFEE_OUT", "NPT4_PUB", "NPT4_PRIV", "PCTPELL", "C150_4", "C150_L4"];
const required = ["UNITID", "INSTNM", "STABBR"];
const normalized = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
function number(raw: string | undefined, max: number) {
  if (!raw || !/^\d+(?:\.\d+)?$/.test(raw.trim())) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n <= max ? n : null;
}
function values(row: Record<string, string>) {
  const pub = number(row.NPT4_PUB, 1e6),
    priv = number(row.NPT4_PRIV, 1e6);
  return {
    inState: number(row.TUITIONFEE_IN, 1e6),
    outOfState: number(row.TUITIONFEE_OUT, 1e6),
    net: pub !== null && priv !== null ? null : (pub ?? priv),
    pell: number(row.PCTPELL, 1),
    completion4: number(row.C150_4, 1),
    completionShort: number(row.C150_L4, 1),
  };
}
export type Metrics = ReturnType<typeof values>;
export type ImportResult = { matched: Map<number, Metrics>; skipped: number };

export async function readScorecard(file: Blob, progress?: (pct: number) => void): Promise<ImportResult> {
  if (!file.size || file.size > 500 * 1024 * 1024) throw Error("Select an unzipped institution CSV up to 500 MB.");
  const byId = new Map(
    schoolDirectory()
      .colleges.filter((x) => x.reference)
      .map((x) => [String(x.reference!.id), x]),
  );
  const matched = new Map<number, Metrics>();
  const seen = new Set<string>();
  let total = 0,
    failed = false;
  const parser = parse({
    bom: true,
    skip_empty_lines: true,
    max_record_size: 1024 * 1024,
    columns: (cols: string[]) => {
      const names = cols.map((x) => x.trim().toUpperCase());
      if (!required.every((k) => names.includes(k)) || !indicators.some((k) => names.includes(k)))
        throw Error("Missing fields");
      const use = new Set([...required, ...indicators]);
      if (names.some((k, i) => use.has(k) && names.indexOf(k) !== i)) throw Error("Repeated fields");
      return names.map((k) => (use.has(k) ? k : false));
    },
  });
  parser.on("error", () => {
    failed = true;
  });
  parser.on("data", (row: Record<string, string>) => {
    total++;
    const id = row.UNITID.trim(),
      school = byId.get(id);
    if (!school?.reference) return;
    if (seen.has(id)) {
      matched.delete(Number(id));
      return;
    }
    seen.add(id);
    if (school.reference.state !== row.STABBR.trim() || normalized(row.INSTNM) !== normalized(school.name)) return;
    const fields = values(row);
    if (Object.values(fields).some((v) => v !== null)) matched.set(Number(id), fields);
  });
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const chunk = 256 * 1024;
  try {
    for (let i = 0; i < file.size; i += chunk) {
      const bytes = await file.slice(i, i + chunk).arrayBuffer();
      parser.write(decoder.decode(bytes, { stream: true }));
      if (failed) throw Error();
      progress?.(Math.min(99, Math.floor((100 * (i + bytes.byteLength)) / file.size)));
    }
    await new Promise<void>((resolve, reject) => {
      parser.once("end", resolve);
      parser.once("error", reject);
      parser.end(decoder.decode());
    });
    if (failed) throw Error();
  } catch {
    throw Error(
      "Could not read this file. Use the unzipped College Scorecard institution CSV with UNITID, INSTNM, STABBR and cost, aid or completion fields.",
    );
  }
  if (matched.size === 0)
    throw Error("No unambiguous campus matches with usable figures. Check the institution file and release.");
  progress?.(100);
  return { matched, skipped: total - matched.size };
}
