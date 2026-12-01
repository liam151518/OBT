export type PackSize = 1 | 3 | 5;
export type DeliveryMethod = "standard" | "insured" | "founder";

export type SummaryLine = {
  slug: string;
  name: string;
  color: string;
  size: string;
  qty: number;
  packSize: PackSize;
  packEligible: boolean;
  unitShelfCents: number;
  unitCostCents: number;
  image?: string;
};

export type OrderSummaryInput = {
  lines: SummaryLine[];
  codePercent?: number;
  codeKind?: "affiliate" | "broadcast" | null;
  keepOfferActive?: boolean;
  creditCents?: number;
  deliveryMethod?: DeliveryMethod | null;
};

export type OrderSummary = {
  shelfGoodsCents: number;
  goodsCents: number;
  packSavingsCents: number;
  discountCents: number;
  discountKind: "affiliate" | "broadcast" | "keep_offer" | null;
  creditSpentCents: number;
  goodsAfterCreditCents: number;
  shippingCents: number;
  totalCents: number;
  earnedCreditCents: number;
  freeDeliveryRemainingCents: number;
  creditThresholdRemainingCents: number;
  lines: Array<SummaryLine & { lineTotalCents: number }>;
};

const FREE_STANDARD = 100_000;
const CREDIT_THRESHOLD = 180_000;
const CREDIT_GRANT = 15_000;

export function packRate(packSize: PackSize) {
  if (packSize === 3) return 0.9;
  if (packSize === 5) return 0.92;
  return 1;
}

export function shippingCents(goodsAfterCreditCents: number, method: DeliveryMethod | null | undefined) {
  if (!method) return 0;
  const free = goodsAfterCreditCents >= FREE_STANDARD;
  if (method === "founder") return 250_000;
  if (method === "insured") return free ? 9_900 : 19_800;
  return free ? 0 : 9_900;
}

export function orderSummary(input: OrderSummaryInput): OrderSummary {
  const lines = input.lines.map((line) => {
    const units = line.qty * line.packSize;
    const rate = line.packEligible ? packRate(line.packSize) : 1;
    const lineTotalCents = Math.round(line.unitShelfCents * units * rate);
    return { ...line, lineTotalCents };
  });
  const shelfGoodsCents = input.lines.reduce(
    (sum, line) => sum + line.unitShelfCents * line.qty * line.packSize,
    0,
  );
  const goodsCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const packSavingsCents = shelfGoodsCents - goodsCents;
  const codePercent = input.codePercent ?? 0;
  const codeDiscount = codePercent > 0 ? Math.floor((goodsCents * codePercent) / 100) : 0;
  const keep =
    codeDiscount === 0 && input.keepOfferActive ? Math.floor((goodsCents * 5) / 100) : 0;
  const discountCents = codeDiscount || keep;
  const discountKind = codeDiscount
    ? input.codeKind === "broadcast"
      ? "broadcast"
      : "affiliate"
    : keep
      ? "keep_offer"
      : null;
  const net = goodsCents - discountCents;
  const creditSpentCents = Math.min(input.creditCents ?? 0, Math.max(net, 0));
  const goodsAfterCreditCents = net - creditSpentCents;
  const method = input.deliveryMethod ?? null;
  const ship = shippingCents(goodsAfterCreditCents, method);
  return {
    shelfGoodsCents,
    goodsCents,
    packSavingsCents,
    discountCents,
    discountKind,
    creditSpentCents,
    goodsAfterCreditCents,
    shippingCents: ship,
    totalCents: goodsAfterCreditCents + ship,
    earnedCreditCents: net >= CREDIT_THRESHOLD ? CREDIT_GRANT : 0,
    freeDeliveryRemainingCents: Math.max(FREE_STANDARD - goodsAfterCreditCents, 0),
    creditThresholdRemainingCents: Math.max(CREDIT_THRESHOLD - net, 0),
    lines,
  };
}

export const DELIVERY_COPY = {
  standard: "Courier to your door.",
  insured: "Tracked courier with cover.",
  founder: "A founder brings the order and stays for a coffee.",
} as const;
