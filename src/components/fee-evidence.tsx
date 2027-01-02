import type { FeeReview } from "../lib/scholarships/reviews";

function Reference({ href, label }: { href: string; label: string }) {
  const host = new URL(href).hostname;
  return (
    <a href={href} title={host} aria-label={`${label} on ${host} (opens in a new tab)`} rel="noreferrer" target="_blank">
      {label}
    </a>
  );
}

export function FeeEvidence({ review }: { review?: FeeReview }) {
  if (!review) return null;
  const label = {
    confirmed: "Fee verified",
    undisclosed: "Fee not disclosed",
    unavailable: "Couldn’t verify fee",
  }[review.status];
  return (
    <details className="mt-1 text-sm">
      <summary className="cursor-pointer py-2 text-primary underline">
        {label} · {review.checked_on}
      </summary>
      <p className="mb-1">{review.note}</p>
      <Reference href={review.source} label="Review source" />
      {review.extra && (
        <>
          {" · "}
          <Reference href={review.extra} label="More guidance" />
        </>
      )}
      {review.additional && (
        <>
          {" · "}
          <Reference href={review.additional} label="Supporting source" />
        </>
      )}
    </details>
  );
}
