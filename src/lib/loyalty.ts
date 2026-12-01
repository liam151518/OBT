export type Loyalty = "New" | "Returning" | "Loyal" | "Quiet";

const QUIET_AFTER_DAYS = 120;

export function loyaltyWord(paidOrders: number, lastPaidAt: number | null, now = Date.now()): Loyalty {
  if (paidOrders <= 1) return "New";
  const days = lastPaidAt ? (now - lastPaidAt) / (24 * 60 * 60 * 1000) : Infinity;
  if (days > QUIET_AFTER_DAYS) return "Quiet";
  if (paidOrders >= 3) return "Loyal";
  return "Returning";
}
