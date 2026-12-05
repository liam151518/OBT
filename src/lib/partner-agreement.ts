import { createHash } from "node:crypto";

export const AGREEMENT_VERSION = "v1.0";

export const AGREEMENT_TEXT =
  "One Body Temple Partner Terms v1.0: Partner codes apply only to authentic community referrals, never coupon-aggregator scraping or paid search bidding on One Body Temple brand terms. Commission accrues on recognised paid orders only (excluding cancelled or refunded orders) and may be redeemed as +10% OBT store credit or South African EFT payout.";

export const AGREEMENT_HASH = createHash("sha256").update(AGREEMENT_TEXT).digest("hex");
