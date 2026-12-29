import identifiers from "../../../data/colleges/identifiers.json";
import schools from "../../../data/colleges/us.json";
import { FILES } from "../scholarships/local";

const normalize = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const counts = new Map<string, number>();
for (const [name] of schools) counts.set(name, (counts.get(name) ?? 0) + 1);
const directories = Object.values(FILES)
  .flat()
  .filter((x) => x.kind === "college");
const aid = new Map(
  directories.filter((x) => directories.filter((y) => y.name === x.name).length === 1).map((x) => [x.name, x]),
);

const crosswalk: Record<string, (number | string)[]> = identifiers;
export const colleges = schools.map(([name, url]) => {
  const domain = new URL(url).hostname.replace(/^www\./, "");
  const entry = counts.get(name) === 1 ? crosswalk[name] : undefined;
  return {
    reference: entry ? { id: Number(entry[0]), state: String(entry[1]) } : undefined,
    name,
    url,
    domain,
    aid: counts.get(name) === 1 ? aid.get(name) : undefined,
    search: normalize(name + " " + domain),
  };
});

export function findSchools(query: string, withAid: boolean) {
  const words = normalize(query).split(" ");
  return colleges.filter((x) => (!withAid || x.aid) && words.every((word) => x.search.includes(word)));
}
