import { applicationFee } from "@/lib/scholarships/fee";

export function FeeFlag({ cents }: { cents: number | null }) {
  const fee = applicationFee(cents);
  const tone = fee.kind === "zero" ? "text-primary" : "text-accent";
  return <p className={`mt-2 text-sm font-bold ${tone}`}>{fee.text}</p>;
}
