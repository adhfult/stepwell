import { it, expect } from "vitest";
import { readScorecard } from "./scorecard";
import { schoolDirectory } from "./colleges";
import { states } from "./model";
const { colleges } = schoolDirectory();
const header = "UNITID,INSTNM,STABBR,TUITIONFEE_IN,TUITIONFEE_OUT,NPT4_PUB,NPT4_PRIV,PCTPELL,C150_4,C150_L4";
const one = "144865,College of DuPage,IL,1200,3000,0,NULL,0.3,NULL,0.41";
const two = "166683,Massachusetts Institute of Technology,MA,PrivacySuppressed,NULL,NULL,7400,0.21,0.99,NA";
const csv = (...rows: string[]) => new Blob(["\uFEFF" + [header, ...rows].join("\r\n")]);
it("keeps federal references distinct and corroborates campus aid links", () => {
  const rows = colleges.flatMap((x) => (x.reference ? [x.reference] : []));
  expect(rows).toHaveLength(2689);
  expect(new Set(rows.map((x) => x.id)).size).toBe(rows.length);
  expect(rows.every((x) => Number.isInteger(x.id) && states.includes(x.state))).toBe(true);
  expect(new Set(rows.map((x) => x.state)).size).toBe(51);
  for (const c of colleges.filter((c) => c.aid)) expect(c.reference?.id).toBe(c.aid?.unitid);
});
it("reads institution fields and keeps valid zero, unknowns and duration separate", async () => {
  const result = await readScorecard(csv(one, two));
  expect(result.matched.get(144865)).toEqual({
    inState: 1200,
    outOfState: 3000,
    net: 0,
    pell: 0.3,
    completion4: null,
    completionShort: 0.41,
  });
  expect(result.matched.get(166683)).toMatchObject({
    inState: null,
    net: 7400,
    completion4: 0.99,
    completionShort: null,
  });
});
it("rejects conflicting IDs, ambiguous and mismatched rows", async () => {
  for (const row of [one, one.replace("DuPage", "Other"), one.replace("IL", "IN")]) {
    const result = await readScorecard(csv(one, row, two));
    expect([...result.matched.keys()]).toEqual([166683]);
    expect(result.skipped).toBe(2);
  }
  await expect(readScorecard(csv(one.replace("DuPage", "Other")))).rejects.toThrow("No unambiguous");
});
it("rejects invalid rates, conflicting net prices and malformed documents", async () => {
  const x = await readScorecard(csv(two.replace("0.21", "1.1").replace("NULL,7400", "1234,7400")));
  expect(x.matched.get(166683)).toMatchObject({ net: null, pell: null });
  for (const content of ["bad,header\na,b", header + '\n1,"unfinished', header + "\n123,4"])
    await expect(readScorecard(new Blob([content]))).rejects.toThrow();
});
it("streams large quoted fields and ignores unrelated data", async () => {
  const result = await readScorecard(
    new Blob([header + ",OTHER\n" + one + ',"' + "a,b\n".repeat(81000) + '"\n' + two + ",hello"]),
  );
  expect(result.matched.size).toBe(2);
});
