// The application fee is independent of the award, tuition and participation costs.
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function applicationFee(cents?: number | null) {
  if (cents == null || !Number.isSafeInteger(cents) || cents < 0) {
    return { kind: "unknown", text: "Application fee unknown. Check with the sponsor before applying." } as const;
  }
  if (cents === 0) return { kind: "zero", text: "No application fee in record" } as const;
  return { kind: "charge", text: `Application fee of ${usd.format(cents / 100)}. Verify before paying.` } as const;
}
