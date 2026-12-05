import { createHash } from "node:crypto";

export const AGREEMENT_VERSION = "v1.0";

export const AGREEMENT_TEXT =
  "One Body Temple Partner Terms v1.0: Partner codes apply only to authentic community referrals, never coupon-aggregator scraping or paid search bidding on One Body Temple brand terms. Commission accrues on recognised paid orders only (excluding cancelled or refunded orders) and may be redeemed as +10% OBT store credit or South African EFT payout.";

export const AGREEMENT_HASH = createHash("sha256").update(AGREEMENT_TEXT).digest("hex");

/**
 * Every clause the partner must tick before a signature is accepted. The
 * server rejects a signature unless all of them are present, so a partner
 * cannot be bound by a checkbox they never saw.
 */
export const CONSENT_CLAUSES = [
  { id: "read_terms", label: "I have read the partner terms in full." },
  {
    id: "paid_orders_only",
    label: "I understand commission accrues only on orders that are paid, and not on cancelled or refunded orders.",
  },
  {
    id: "own_bank_account",
    label: "I confirm any bank account I add is mine, or that I am authorised to use it.",
  },
  {
    id: "payouts_approved",
    label: "I understand payouts are reviewed and approved by One Body Temple before they are sent.",
  },
] as const;

export const CONSENT_IDS = CONSENT_CLAUSES.map((clause) => clause.id);

/** Human-readable summary of what a partner code does, shown during onboarding. */
export const HOW_IT_WORKS = [
  {
    title: "Your code gives buyers a discount",
    body: "Anyone who checks out with your code gets the buyer discount set for you. Share the link or the code itself.",
  },
  {
    title: "You earn commission on paid orders",
    body: "Commission accrues once an order is paid and recognised. Cancelled, refunded, and unpaid orders never earn commission.",
  },
  {
    title: "You choose how you are paid",
    body: "Take +10% store credit on your shopper account, or a South African EFT transfer to your bank account.",
  },
  {
    title: "Payouts are approved by the desk",
    body: "You request a payout from your balance. The desk reviews and approves it, then the money is sent.",
  },
] as const;
