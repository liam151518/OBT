import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { FounderCertificate } from "@/components/buying/founder-certificate";
import { OrderTimeline, StatusPill } from "@/components/desk/ui/primitives";
import { getAllProducts } from "@/data/products";
import { formatCents, formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const FALLBACK_THUMBS = new Map(getAllProducts().map((p) => [p.slug, p.representative.src]));

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  const { id } = await params;
  if (!userId) return null;

  const data = await fetchQuery(api.checkout.getMine, {
    userId,
    orderId: id as Id<"orders">,
  });

  if (!data) {
    return (
      <main className="space-y-4">
        <Link href="/account" className="text-sm font-medium underline underline-offset-4">
          ← Orders
        </Link>
        <h1 className="font-serif text-3xl tracking-tight">Order not found</h1>
      </main>
    );
  }

  const { order, lines } = data;
  const address = order.address;
  const shelfGoodsCents =
    order.shelfGoodsCents ??
    lines.reduce((s, l) => s + l.lineTotalCents, 0) + (order.packSavingsCents ?? 0);

  return (
    <main className="space-y-6">
      <Link
        href="/account"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/70 hover:text-ink"
      >
        <span aria-hidden>←</span>
        <span>Orders</span>
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">
            {order.reference ?? "Order"}
          </h1>
          <p className="tabular mt-1 text-xs text-ink/55">
            Placed {formatDateTime(order.createdAt)}
          </p>
        </div>
        <StatusPill status={order.status} />
      </div>

      <div className="rounded-2xl border border-black/10 bg-bone/50 p-5">
        <OrderTimeline status={order.status} />
      </div>

      {address ? (
        <div className="rounded-2xl border border-black/10 bg-white p-5 text-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
            Delivery ({order.deliveryMethod ?? "standard"})
          </p>
          <p className="mt-1.5 font-medium text-ink">{order.payerName}</p>
          <p className="text-ink/75">
            {address.line}, {address.city}, {address.province} {address.postalCode}
          </p>
        </div>
      ) : null}

      <ul className="divide-y divide-black/10 rounded-2xl border border-black/10 bg-white px-5">
        {lines.map((line) => {
          const thumb =
            line.image ||
            FALLBACK_THUMBS.get(line.productSlug) ||
            "/products/solid-color-t-shirt-black-1.webp";
          return (
            <li key={line._id} className="flex items-center gap-4 py-4">
              <img
                src={thumb}
                alt=""
                className="h-20 w-16 shrink-0 rounded-lg border border-black/10 bg-white object-contain p-1"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink">{line.productName}</span>
                <span className="mt-0.5 block text-xs text-ink/60">
                  {line.founderPack ? "Founder's Pack · " : ""}
                  {line.colorName} · {line.size} × {line.quantity}
                </span>
              </span>
              <span className="tabular text-sm font-semibold">{formatCents(line.lineTotalCents)}</span>
            </li>
          );
        })}
      </ul>

      <dl className="tabular max-w-md space-y-2 rounded-2xl border border-black/10 bg-bone/65 p-6 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink/70">Goods (shelf)</dt>
          <dd>{formatCents(shelfGoodsCents)}</dd>
        </div>
        {(order.packSavingsCents ?? 0) > 0 ? (
          <div className="flex justify-between">
            <dt className="text-ink/70">Pack saving</dt>
            <dd className="font-medium text-ember">-{formatCents(order.packSavingsCents ?? 0)}</dd>
          </div>
        ) : null}
        {(order.discountCents ?? 0) > 0 ? (
          <div className="flex justify-between">
            <dt className="text-ink/70">
              {order.discountKind === "keep_offer"
                ? "Keep-offer (5%)"
                : `Code${order.affiliateCode ? ` (${order.affiliateCode})` : ""}`}
            </dt>
            <dd className="font-medium text-ember">-{formatCents(order.discountCents ?? 0)}</dd>
          </div>
        ) : null}
        {(order.creditSpentCents ?? 0) > 0 ? (
          <div className="flex justify-between">
            <dt className="text-ink/70">Store credit</dt>
            <dd className="font-medium text-ember">-{formatCents(order.creditSpentCents ?? 0)}</dd>
          </div>
        ) : null}
        {typeof order.shippingCents === "number" ? (
          <div className="flex justify-between">
            <dt className="text-ink/70">Delivery ({order.deliveryMethod ?? "standard"})</dt>
            <dd>{order.shippingCents === 0 ? "Free" : formatCents(order.shippingCents)}</dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between border-t border-black/10 pt-3 text-base font-semibold">
          <dt>Total</dt>
          <dd className="font-serif text-2xl">{formatCents(order.totalCents)}</dd>
        </div>
        {(order.earnedCreditCents ?? 0) > 0 ? (
          <div className="flex justify-between pt-1 text-xs text-ink/60">
            <dt>Next-order credit (90 days)</dt>
            <dd>{formatCents(order.earnedCreditCents ?? 0)}</dd>
          </div>
        ) : null}
      </dl>

      {lines
        .filter((line) => line.founderPack)
        .map((line) => (
          <FounderCertificate
            key={line._id}
            reference={order.reference ?? "Order"}
            product={line.productName}
            size={line.size}
            colors={line.colorName}
            holder={order.payerName}
          />
        ))}
    </main>
  );
}
