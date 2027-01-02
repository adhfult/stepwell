import evidence from "../../../data/scholarships/reviews/fees.json";

export type FeeReview = {
  status: "confirmed" | "undisclosed" | "unavailable";
  checked_on: string;
  cents: number | null;
  source: string;
  extra?: string;
  additional?: string;
  note: string;
};

const reviews = new Map<string, FeeReview>(Object.entries(evidence) as [string, FeeReview][]);

// Never show a zero-fee claim against a different import of the same award.
// The local demo and new, unaudited listings have no matching public review.
export function feeReview(id: string, cents: number | null | undefined) {
  const review = reviews.get(id);
  if (!review || review.cents !== (cents ?? null)) return undefined;
  return review;
}

export function currentFee(id: string, cents: number | null | undefined) {
  if (!reviews.has(id)) return cents ?? null;
  const review = feeReview(id, cents);
  return review?.status === "confirmed" ? review.cents : null;
}
