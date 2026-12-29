// Build the report allowlist from the same local sources and IDs as the cards.
import { allRecords } from "../src/lib/planner/catalog";
import { cycles } from "../src/lib/planner/cycles";
import { challenges } from "../src/lib/planner/challenges";
import { matchPrograms } from "../src/lib/planner/paths";
import { blank } from "../src/lib/planner/model";
import { FILES } from "../src/lib/scholarships/local";

export const ids = [
  ...allRecords,
  ...cycles,
  ...challenges,
  ...matchPrograms(blank()),
  ...Object.values(FILES).flat(),
].map((x) => x.id);
