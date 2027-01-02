import { expect, it } from "vitest";
import { applicationFee } from "./fee";

it.each([null, undefined, NaN, -1, 1.2, Infinity])("warns for missing or invalid fee %s", (value) => {
  const fee = applicationFee(value);
  expect(fee.kind).toBe("unknown");
  expect(fee.text).toContain("unknown");
  expect(fee.text).not.toMatch(/free|no application fee/i);
});

it("requires explicit zero and preserves cents", () => {
  expect(applicationFee(0).kind).toBe("zero");
  expect(applicationFee(1).kind).toBe("charge");
  expect(applicationFee(1250).text).toContain("$12.50");
});
