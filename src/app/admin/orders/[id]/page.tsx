import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { getAllProducts } from "@/data/products";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { BackLink, CopyButton, OrderTimeline, StatusPill } from "@/components/desk/ui/primitives";
import { formatCents, formatDateTime } from "@/lib/format";
import { staffClient } from "@/lib/session";

export const dynamic = "force-dynamic";

const ALLOWED_NEXT: Record<string, { status: string; label: string; primary?: boolean }[]> = {
  pending: [
    { status: "paid", label: "Mark paid", primary: true },
    { status: "cancelled", label: "Cancel order" },
  ],
  pending_payment: [
    { status: "paid", label: "Mark paid", primary: true },
    { status: "cancelled", label: "Cancel order" },
  ],
  paid: [
    { status: "packing", label: "Start packing", primary: true },
    { status: "refund_needed", label: "Flag refund" },
    { status: "cancelled", label: "Cancel order" },
  ],
  packing: [
    { status: "shipped", label: "Mark shipped", primary: true },
    { status: "refund_needed", label: "Flag refund" },
  ],
  shipped: [
    { status: "delivered", label: "Mark delivered", primary: true },
    { status: "refund_needed", label: "Flag refund" },
  ],
  delivered: [{ status: "refund_needed", label: "Flag refund" }],
  refund_needed: [{ status: "cancelled", label: "Mark refunded & closed", primary: true }],
  cancelled: [],
};

const FALLBACK_THUMBS = new Map(getAllProducts().map((p) => [p.slug, p.representative.src]));

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const secret = await staffClient();
  const { id } = await params;
  const data = await fetchQuery(api.checkout.getForDesk, {
    secret,
    orderId: id as Id<"orders">,
  });

  if (!data) {
    return (
      <main className="space-y-4">
        <BackLink href="/admin/orders" label="Orders" />
        <p className="text-sm text-[#5C5C5C]">Order not found.</p>
      </main>
    );
  }

  async function moveStatus(nextStatus: string) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.checkout.setStatus, {
      secret: s,
      orderId: id as Id<"orders">,
      status: nextStatus,
    });
    revalidatePath(`/admin/orders/${id}`);
    revalidatePath("/admin/orders");
    revalidatePath("/admin");
  }

  const { order, lines, customer, attribution } = data;
  const transitions = ALLOWED_NEXT[order.status] ?? [];
  const formattedAddress = order.address
    ? `${order.payerName ?? ""}\n${order.address.line}\n${order.address.city}, ${order.address.province} ${order.address.postalCode}\n${order.phone ?? ""}`.trim()
    : "";

  const shelfItemsCents =
    order.shelfGoodsCents ??
    lines.reduce((s, l) => s + l.lineTotalCents, 0) + (order.packSavingsCents ?? 0);
  const packSavingsCents = order.packSavingsCents ?? 0;
  const discountCents = order.discountCents ?? 0;
  const creditSpentCents = order.creditSpentCents ?? 0;
  const shippingCents = order.shippingCents ?? 0;

  const discountLabel =
    order.discountKind === "affiliate"
      ? `Partner code (${order.affiliateCode ?? attribution?.code ?? "code"})`
      : order.discountKind === "broadcast"
        ? `Broadcast code (${order.affiliateCode ?? "promo"})`
        : order.discountKind === "keep_offer"
          ? "Keep-offer (5%)"
          : "Discount";

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <BackLink href="/admin/orders" label="Orders" />
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <h1 className="font-serif text-[30px] leading-tight tracking-tight text-[#161616]">
              {order.reference ?? id}
            </h1>
            <StatusPill status={order.status} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/orders/${id}/print`}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#E4E4E0] bg-white px-3.5 text-[13px] font-medium text-[#161616] transition hover:bg-[#F4F4F1]"
          >
            <span>Delivery slip</span>
          </Link>

          {transitions.map((t) => (
            <form key={t.status} action={moveStatus.bind(null, t.status)}>
              <button
                type="submit"
                className={`inline-flex h-9 items-center rounded-[8px] px-3.5 text-[13px] font-medium transition ${
                  t.primary
                    ? "bg-[#C2410C] text-white hover:bg-[#A33509]"
                    : "border border-[#E4E4E0] bg-white text-[#161616] hover:bg-[#F4F4F1]"
                }`}
              >
                {t.label}
              </button>
            </form>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Fulfilment progress</CardTitle>
          <span className="tabular text-[12px] text-[#5C5C5C]">
            Placed {formatDateTime(order.createdAt)}
            {order.paidAt ? ` · Paid ${formatDateTime(order.paidAt)}` : ""}
          </span>
        </CardHeader>
        <CardContent>
          <OrderTimeline status={order.status} />
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-12">
        {/* Line items + Payment reconciliation */}
        <Card className="xl:col-span-8">
          <CardHeader>
            <CardTitle>Order lines & payment reconciliation</CardTitle>
            <span className="tabular text-[12px] text-[#5C5C5C]">
              {lines.reduce((s, l) => s + l.quantity, 0)} units
            </span>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="divide-y divide-[#E4E4E0] rounded-[8px] border border-[#E4E4E0]">
              {lines.map((line) => {
                const thumb =
                  line.image ||
                  FALLBACK_THUMBS.get(line.productSlug) ||
                  "/products/solid-color-t-shirt-black-1.webp";
                const rawCost = line.unitCost ?? 0;
                const unitCostCents = rawCost > 0 && rawCost < 1_000 ? rawCost * 100 : rawCost;
                const lineCost = unitCostCents * line.quantity;
                const lineMargin = line.lineTotalCents - lineCost;

                return (
                  <div key={line._id} className="flex items-center justify-between gap-4 p-3.5 text-[13px]">
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={thumb}
                        alt={line.productName}
                        width={40}
                        height={50}
                        className="h-[50px] w-[40px] shrink-0 rounded-[5px] border border-[#E4E4E0] bg-white object-contain"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#161616]">
                          {line.productName}
                          {line.founderPack
                            ? " · Founder's Pack"
                            : line.packSize && line.packSize > 1
                              ? ` · ${line.packSize}-Pack`
                              : ""}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#5C5C5C]">
                          {line.colorName} · Size {line.size} · Qty {line.quantity}
                        </p>
                        {unitCostCents > 0 ? (
                          <p className="tabular mt-0.5 text-[11px] text-[#6E6E6E]">
                            Snapshotted margin: {formatCents(lineMargin)}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="tabular shrink-0 text-right font-semibold text-[#161616]">
                      {formatCents(line.lineTotalCents)}
                    </div>
                  </div>
                );
              })}
            </div>

            <dl className="space-y-2 rounded-[8px] border border-[#E4E4E0] bg-[#FAFAF8] p-4 text-[13px] tabular">
              <div className="flex justify-between">
                <dt className="text-[#5C5C5C]">Items (shelf)</dt>
                <dd className="text-[#161616]">{formatCents(shelfItemsCents)}</dd>
              </div>
              {packSavingsCents > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-[#5C5C5C]">Pack savings</dt>
                  <dd className="text-[#166534]">-{formatCents(packSavingsCents)}</dd>
                </div>
              ) : null}
              {discountCents > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-[#5C5C5C]">{discountLabel}</dt>
                  <dd className="text-[#166534]">-{formatCents(discountCents)}</dd>
                </div>
              ) : null}
              {creditSpentCents > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-[#5C5C5C]">Store credit applied</dt>
                  <dd className="text-[#166534]">-{formatCents(creditSpentCents)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-[#5C5C5C]">
                  Delivery ({order.deliveryMethod ?? "standard"})
                </dt>
                <dd className="text-[#161616]">
                  {shippingCents === 0 ? "Free" : formatCents(shippingCents)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#E4E4E0] pt-2.5 text-[15px] font-semibold">
                <dt className="text-[#161616]">Collected total</dt>
                <dd className="text-[#161616]">{formatCents(order.totalCents)}</dd>
              </div>
              {(order.earnedCreditCents ?? 0) > 0 ? (
                <div className="flex justify-between pt-1 text-[12px] text-[#5C5C5C]">
                  <dt>Next-order credit earned (90D)</dt>
                  <dd>{formatCents(order.earnedCreditCents ?? 0)}</dd>
                </div>
              ) : null}
            </dl>
          </CardContent>
          <CardFooter>
            <span>Payment gateway: Stitch ({order.paymentId ?? "awaiting confirmation"})</span>
            <span>Currency: {order.currency}</span>
          </CardFooter>
        </Card>

        {/* Shipping & Customer card */}
        <div className="space-y-4 xl:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle>Shipping destination</CardTitle>
              {formattedAddress ? <CopyButton text={formattedAddress} label="Copy address" /> : null}
            </CardHeader>
            <CardContent className="space-y-1.5 text-[13px]">
              {order.address ? (
                <>
                  <p className="font-semibold text-[#161616]">{order.payerName}</p>
                  <p className="text-[#5C5C5C]">{order.address.line}</p>
                  <p className="text-[#5C5C5C]">
                    {order.address.city}, {order.address.province} {order.address.postalCode}
                  </p>
                  {order.phone ? (
                    <p className="tabular pt-1 text-[12.5px] text-[#5C5C5C]">{order.phone}</p>
                  ) : null}
                </>
              ) : (
                <p className="text-[#6E6E6E]">No structured shipping address stored.</p>
              )}
            </CardContent>
            <CardFooter>
              <span>Method: {order.deliveryMethod ?? "standard"}</span>
              {order.deliveryMethod === "founder" ? (
                <span className="font-semibold text-[#C2410C]">Arrange 30D coffee visit</span>
              ) : null}
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Buyer</CardTitle>
              {customer ? (
                <Link
                  href={`/admin/customers/${customer._id}`}
                  className="text-[12px] font-medium text-[#161616] underline"
                >
                  View profile
                </Link>
              ) : null}
            </CardHeader>
            <CardContent className="space-y-1 text-[13px]">
              <p className="font-semibold text-[#161616]">
                {customer?.name ?? order.payerName ?? "Guest buyer"}
              </p>
              {order.email ? (
                <a href={`mailto:${order.email}`} className="block text-[#5C5C5C] underline">
                  {order.email}
                </a>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
