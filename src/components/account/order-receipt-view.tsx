"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  AccountOrderTimeline,
  AccountStatusBadge,
} from "@/components/account/account-primitives";
import { reorderLine } from "@/components/account/orders-room";
import type { AccountOrder } from "@/components/account/types";
import { FounderCertificate } from "@/components/buying/founder-certificate";
import { CopyButton } from "@/components/desk/ui/primitives";
import type { Product } from "@/data/products";
import { formatCents, formatDateTime } from "@/lib/format";

export function OrderReceiptView({
  order,
  catalog,
}: {
  order: AccountOrder;
  catalog: Product[];
}) {
  const catalogMap = useMemo(() => new Map(catalog.map((p) => [p.slug, p])), [catalog]);
  const address = order.address;
  const shelfGoodsCents =
    order.shelfGoodsCents ??
    order.lines.reduce((s, l) => s + l.lineTotalCents, 0) + (order.packSavingsCents ?? 0);

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/account"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-semibold text-ink ring-1 ring-black/12 shadow-2xs transition hover:bg-bone/70"
        >
          <span aria-hidden>←</span>
          <span>Orders &amp; Rotation</span>
        </Link>

        <Link
          href={`/account?section=support&orderId=${order._id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black"
        >
          <span>Help with this order</span>
        </Link>
      </div>

      {/* ORDER HEADER */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-black/[0.09] bg-white p-6 shadow-[0_1px_3px_rgba(14,14,14,0.04)]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">
              {order.reference ?? "Order"}
            </h1>
            {order.reference ? <CopyButton text={order.reference} label="Copy ref" /> : null}
            <AccountStatusBadge status={order.status} />
          </div>
          <p className="tabular mt-1.5 text-xs text-ink/60">
            Placed {formatDateTime(order.createdAt)}
            {order.paidAt ? ` · Paid ${formatDateTime(order.paidAt)}` : ""}
          </p>
        </div>

        <div className="text-left sm:text-right">
          <span className="block text-[11px] text-ink/55">Order total</span>
          <span className="tabular font-serif text-3xl text-ink">
            {formatCents(order.totalCents)}
          </span>
        </div>
      </div>

      {/* TIMELINE */}
      <div className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.03)]">
        <AccountOrderTimeline status={order.status} />
      </div>

      {/* 12-COLUMN ITEMS + INVOICE */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
            <div className="flex items-center justify-between border-b border-black/[0.08] px-5 py-4">
              <h2 className="font-serif text-lg tracking-tight text-ink">Pieces Ordered</h2>
              <span className="tabular text-xs font-medium text-ink/60">
                {order.lines.reduce((s, l) => s + l.quantity, 0)} total units
              </span>
            </div>

            <ul className="divide-y divide-black/[0.07] px-5">
              {order.lines.map((line) => {
                const thumb =
                  line.image ||
                  catalogMap.get(line.productSlug)?.representative.src ||
                  "/products/solid-color-t-shirt-black-1.webp";
                return (
                  <li
                    key={line._id}
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <img
                        src={thumb}
                        alt=""
                        className="h-20 w-16 shrink-0 rounded-xl border border-black/10 bg-white object-contain p-1"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/product/${line.productSlug}`}
                            className="text-sm font-semibold text-ink hover:underline"
                          >
                            {line.productName}
                          </Link>
                          {line.founderPack ? (
                            <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-white">
                              Founder&apos;s Pack
                            </span>
                          ) : line.packSize && line.packSize > 1 ? (
                            <span className="rounded-md bg-bone px-1.5 py-0.5 text-[10px] font-semibold text-ink">
                              {line.packSize}-Pack
                            </span>
                          ) : null}
                        </div>
                        <p className="tabular mt-0.5 text-xs text-ink/60">
                          {line.colorName} · Size {line.size} × {line.quantity}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => reorderLine(line, catalogMap)}
                            className="h-7 rounded-lg border border-black/12 bg-[#F8F7F4] px-2.5 text-[11px] font-semibold text-ink transition hover:bg-bone"
                          >
                            Buy again
                          </button>
                          <Link
                            href="/account?section=reviews"
                            className="text-[11px] font-medium text-ink/65 hover:text-ink hover:underline"
                          >
                            Rate piece
                          </Link>
                        </div>
                      </div>
                    </div>

                    <span className="tabular text-sm font-semibold text-ink">
                      {formatCents(line.lineTotalCents)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {order.lines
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
        </div>

        <aside className="space-y-4 lg:col-span-5">
          <section className="rounded-2xl border border-black/[0.09] bg-white p-6 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
            <h2 className="font-serif text-lg tracking-tight text-ink">Payment Breakdown</h2>
            <dl className="tabular mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink/65">Goods (shelf)</dt>
                <dd className="text-ink">{formatCents(shelfGoodsCents)}</dd>
              </div>

              {(order.packSavingsCents ?? 0) > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-ink/65">Pack saving</dt>
                  <dd className="font-semibold text-ink">
                    -{formatCents(order.packSavingsCents ?? 0)}
                  </dd>
                </div>
              ) : null}

              {(order.discountCents ?? 0) > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-ink/65">
                    {order.discountKind === "keep_offer"
                      ? "Keep-offer (5%)"
                      : `Code${order.affiliateCode ? ` (${order.affiliateCode})` : ""}`}
                  </dt>
                  <dd className="font-semibold text-ink">
                    -{formatCents(order.discountCents ?? 0)}
                  </dd>
                </div>
              ) : null}

              {(order.creditSpentCents ?? 0) > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-ink/65">Store credit applied</dt>
                  <dd className="font-semibold text-ink">
                    -{formatCents(order.creditSpentCents ?? 0)}
                  </dd>
                </div>
              ) : null}

              {typeof order.shippingCents === "number" ? (
                <div className="flex justify-between">
                  <dt className="text-ink/65">
                    Courier ({order.deliveryMethod ?? "standard"})
                  </dt>
                  <dd className="text-ink">
                    {order.shippingCents === 0 ? "Free" : formatCents(order.shippingCents)}
                  </dd>
                </div>
              ) : null}

              <div className="flex items-baseline justify-between border-t border-black/10 pt-3.5 text-base font-semibold">
                <dt className="text-ink">Total charged</dt>
                <dd className="font-serif text-2xl text-ink">{formatCents(order.totalCents)}</dd>
              </div>

              {(order.earnedCreditCents ?? 0) > 0 ? (
                <div className="flex justify-between rounded-xl bg-bone/65 px-3 py-2 text-xs">
                  <dt className="font-medium text-ink">Next-order credit (90 days)</dt>
                  <dd className="font-semibold text-ink">
                    +{formatCents(order.earnedCreditCents ?? 0)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          {address ? (
            <section className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
                Delivery Destination ({order.deliveryMethod ?? "standard"})
              </p>
              <p className="mt-2 text-sm font-semibold text-ink">{order.payerName}</p>
              <p className="mt-0.5 text-xs leading-5 text-ink/75">
                {address.line}
                <br />
                {address.city}, {address.province} {address.postalCode}
              </p>
              {order.phone ? (
                <p className="tabular mt-2 text-xs text-ink/60">{order.phone}</p>
              ) : null}
            </section>
          ) : null}
        </aside>
      </div>
    </main>
  );
}
