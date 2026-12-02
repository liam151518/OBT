import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { OrderReceiptView } from "@/components/account/order-receipt-view";
import type { AccountOrder } from "@/components/account/types";
import { getAllProducts } from "@/data/products";
import { withLivePrices } from "@/lib/live-catalog";

export const dynamic = "force-dynamic";

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  const { id } = await params;
  if (!userId) return null;

  const [data, catalog] = await Promise.all([
    fetchQuery(api.checkout.getMine, {
      userId,
      orderId: id as Id<"orders">,
    }).catch(() => null),
    withLivePrices(getAllProducts()),
  ]);

  if (!data) {
    return (
      <main className="space-y-4 rounded-2xl border border-black/[0.09] bg-white p-8">
        <Link
          href="/account"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#F8F7F4] px-3.5 text-xs font-semibold text-ink ring-1 ring-black/10"
        >
          <span aria-hidden>←</span>
          <span>Orders &amp; Rotation</span>
        </Link>
        <h1 className="font-serif text-3xl tracking-tight text-ink">Order not found</h1>
        <p className="text-sm text-ink/65">
          This order does not exist or belongs to a different account.
        </p>
      </main>
    );
  }

  const fallbackThumbs = new Map(catalog.map((p) => [p.slug, p.representative.src]));
  const { order: raw, lines: rawLines } = data;

  const order: AccountOrder = {
    _id: String(raw._id),
    reference: raw.reference,
    status: raw.status,
    totalCents: raw.totalCents,
    goodsCents: raw.goodsCents,
    shelfGoodsCents: raw.shelfGoodsCents,
    packSavingsCents: raw.packSavingsCents,
    discountCents: raw.discountCents,
    discountKind: raw.discountKind,
    affiliateCode: raw.affiliateCode,
    creditSpentCents: raw.creditSpentCents,
    earnedCreditCents: raw.earnedCreditCents,
    deliveryMethod: raw.deliveryMethod,
    shippingCents: raw.shippingCents,
    payerName: raw.payerName,
    email: raw.email,
    phone: raw.phone,
    address: raw.address,
    createdAt: raw.createdAt,
    paidAt: raw.paidAt,
    lines: rawLines.map((l) => ({
      _id: String(l._id),
      productSlug: l.productSlug,
      productName: l.productName,
      colorName: l.colorName,
      size: l.size,
      quantity: l.quantity,
      unitPriceCents: l.unitPriceCents,
      lineTotalCents: l.lineTotalCents,
      packSize: l.packSize,
      founderPack: l.founderPack,
      image: l.image || fallbackThumbs.get(l.productSlug),
    })),
  };

  return <OrderReceiptView order={order} catalog={catalog} />;
}
