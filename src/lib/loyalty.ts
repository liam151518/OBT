export type Loyalty = "New" | "Returning" | "Loyal" | "Quiet";
export type LoyaltyTone = "neutral" | "info" | "success" | "warning";

export const QUIET_AFTER_DAYS = 120;

export function loyaltyWord(paidOrders: number, lastPaidAt: number | null, now = Date.now()): Loyalty {
  if (paidOrders <= 1) return "New";
  const days = lastPaidAt ? (now - lastPaidAt) / (24 * 60 * 60 * 1000) : Infinity;
  if (days > QUIET_AFTER_DAYS) return "Quiet";
  if (paidOrders >= 3) return "Loyal";
  return "Returning";
}

export function loyaltyMeta(
  paidOrders: number,
  lastPaidAt: number | null,
  now = Date.now(),
): { word: Loyalty; tone: LoyaltyTone } {
  const word = loyaltyWord(paidOrders, lastPaidAt, now);
  if (word === "Loyal") return { word, tone: "success" };
  if (word === "Returning") return { word, tone: "info" };
  if (word === "Quiet") return { word, tone: "warning" };
  return { word, tone: "neutral" };
}
