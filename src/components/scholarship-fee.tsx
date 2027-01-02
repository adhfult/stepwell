import { feeReview } from "../lib/scholarships/reviews";
import { FeeFlag } from "./fee-flag";
import { FeeEvidence } from "./fee-evidence";

export function ScholarshipFee({ id, cents }: { id: string; cents: number | null }) {
  return (
    <>
      <FeeFlag cents={cents} />
      <FeeEvidence review={feeReview(id, cents)} />
    </>
  );
}
