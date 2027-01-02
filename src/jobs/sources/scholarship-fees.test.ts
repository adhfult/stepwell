import { expect, it } from "vitest";
import { z } from "zod";
import { readOfficialList } from "./official-list.ts";
import { applicationFee } from "../../lib/scholarships/fee.ts";
import { currentFee, feeReview } from "../../lib/scholarships/reviews.ts";
import reviews from "../../../data/scholarships/reviews/fees.json";

const https = z.url({ protocol: /^https$/ });
const evidence = z.object({
  checked_on: z.iso.date(),
  status: z.enum(["confirmed", "undisclosed", "unavailable"]),
  cents: z.number().int().nonnegative().nullable(),
  source: https,
  extra: https.optional(),
  additional: https.optional(),
  note: z.string().trim().min(10),
});

it("links every imported scholarship to a dated fee decision with the same amount", async () => {
  const result = await readOfficialList();
  if (result.status !== "fetched") throw Error("Missing official list");
  expect(result.records.map((r) => r.id).sort()).toEqual(Object.keys(reviews).sort());
  for (const row of result.records) {
    if (row.status !== "valid") throw Error(row.id);
    const amount = row.value.application_fee_cents;
    const review = evidence.parse(feeReview(row.id, amount));
    const links = [review.source, review.extra, review.additional].filter(Boolean);
    expect(new Set(links).size, row.id).toBe(links.length);
    expect(review.cents, row.id).toBe(amount);
    expect(review.status === "confirmed", row.id).toBe(amount !== null);
    expect(currentFee(row.id, amount), row.id).toBe(amount);
    if (amount === null) expect(applicationFee(amount).kind, row.id).toBe("unknown");
  }
});

it("keeps unresolved fees out of the no-fee results even if an old database still reports zero", () => {
  expect(currentFee("pv-coca-cola-scholars", 0)).toBeNull();
  expect(feeReview("pv-coca-cola-scholars", 0)).toBeUndefined();
  expect(currentFee("pv-jack-kent-cooke-college", null)).toBeNull();
  expect(currentFee("pv-jack-kent-cooke-college", 0)).toBe(0);
  expect(feeReview("pv-jack-kent-cooke-college", 0)?.source).toMatch(/^https:\/\/www\.jkcf\.org\//);
});

it("distinguishes documented free filings from guides that omit the fee", () => {
  const tap = feeReview("ny-tuition-assistance-program", 0);
  expect(tap?.status).toBe("confirmed");
  expect(tap?.extra).toMatch(/^https:\/\/www\.cuny\.edu\//);
  expect(currentFee("nd-state-grant", 0)).toBe(0);
  expect(currentFee("nd-state-grant", null)).toBeNull();

  for (const id of ["us-air-force-rotc-high-school-scholarship", "ks-state-scholarship", "va-tuition-assistance-grant"]) {
    expect(feeReview(id, null)?.status, id).toBe("undisclosed");
    expect(applicationFee(currentFee(id, 0)).kind, id).toBe("unknown");
  }
});
