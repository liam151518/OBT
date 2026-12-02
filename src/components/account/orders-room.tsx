"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AccountOrderTimeline,
  AccountStatusBadge,
} from "@/components/account/account-primitives";
import { CopyCode } from "@/components/account/copy-code";
import type {
  AccountBroadcast,
  AccountNavCounts,
  AccountOrder,
  AccountOrderLine,
  AccountProfileData,
  AccountReviewPick,
  AccountTicket,
} from "@/components/account/types";
import { CopyButton } from "@/components/desk/ui/primitives";
import type { Product } from "@/data/products";
import { addCartLine, openBagDrawer } from "@/lib/cart-store";
import { formatCents, formatMajor, formatShortDate } from "@/lib/format";

const ACTIVE_SET = new Set(["pending", "pending_payment", "paid", "packing", "shipped"]);
const DELIVERED_SET = new Set(["delivered"]);
const UNPAID_SET = new Set(["pending", "pending_payment"]);
const PAID_SET = new Set(["paid", "packing", "shipped", "delivered"]);

type FilterKey = "all" | "active" | "delivered" | "unpaid";

function tactileBtn(primary = false) {
  return primary
    ? "inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink px-3.5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    : "inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-ink ring-1 ring-black/[0.12] shadow-[0_1px_0_#fff,0_1px_2px_rgba(14,14,14,0.05)] transition hover:bg-bone/65 hover:ring-black/25 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
}

function sectionLink(baseHref: string, extraQuery: string, section: string, params?: Record<string, string>) {
  const qs = new URLSearchParams(extraQuery || "");
  qs.set("section", section);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v) qs.set(k, v);
    }
  }
  return `${baseHref}?${qs.toString()}`;
}

export function reorderLine(line: AccountOrderLine, catalogMap: Map<string, Product>) {
  const prod = catalogMap.get(line.productSlug);
  const unitShelfCents = prod ? Math.round(prod.price * 100) : line.unitPriceCents;
  const unitCostCents = prod ? Math.round(prod.cost * 100) : Math.round(unitShelfCents * 0.4);
  const packSize = line.packSize && [1, 3, 5].includes(line.packSize) ? line.packSize : 1;
  const variant = prod?.variants.find(
    (v) => v.colorName.toLowerCase() === line.colorName.toLowerCase(),
  );
  addCartLine({
    slug: line.productSlug,
    name: prod?.name ?? line.productName,
    color: variant?.colorName ?? line.colorName,
    size: line.size,
    qty: 1,
    packSize: line.founderPack ? (prod?.variants.length ?? packSize) : packSize,
    packEligible: Boolean(prod?.packEligible),
    founderPack: Boolean(line.founderPack),
    founderColors: line.founderPack ? prod?.variants.map((v) => v.colorName) : undefined,
    unitShelfCents,
    unitCostCents,
    image: variant?.src ?? line.image ?? prod?.representative.src,
  });
  openBagDrawer();
}

export function OrdersRoom({
  orders,
  picks,
  posts = [],
  tickets = [],
  catalog,
  profile,
  counts,
  creditCents,
  baseHref = "/account",
  extraQuery = "",
}: {
  orders: AccountOrder[];
  picks: AccountReviewPick[];
  posts?: AccountBroadcast[];
  tickets?: AccountTicket[];
  catalog: Product[];
  profile: AccountProfileData;
  counts: AccountNavCounts;
  creditCents: number;
  baseHref?: string;
  extraQuery?: string;
}) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");
  const [pickedColorBySlug, setPickedColorBySlug] = useState<Record<string, string>>({});

  const catalogMap = useMemo(() => new Map(catalog.map((p) => [p.slug, p])), [catalog]);
  const paidOrdersCount = useMemo(
    () => orders.filter((o) => PAID_SET.has(o.status)).length,
    [orders],
  );

  const nextMilestone =
    counts.standingWord === "Founder" || counts.standingWord === "Loyal"
      ? { target: 3, current: Math.min(paidOrdersCount, 3), label: "Top standing unlocked" }
      : paidOrdersCount < 2
        ? {
            target: 2,
            current: paidOrdersCount,
            label: `${2 - paidOrdersCount} paid ${2 - paidOrdersCount === 1 ? "order" : "orders"} to Returning`,
          }
        : {
            target: 3,
            current: paidOrdersCount,
            label: "1 paid order to Loyal standing",
          };

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (filter === "active" && !ACTIVE_SET.has(order.status)) return false;
      if (filter === "delivered" && !DELIVERED_SET.has(order.status)) return false;
      if (filter === "unpaid" && !UNPAID_SET.has(order.status)) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      if (order.reference?.toLowerCase().includes(q)) return true;
      return order.lines.some(
        (l) =>
          l.productName.toLowerCase().includes(q) ||
          l.colorName.toLowerCase().includes(q) ||
          l.size.toLowerCase().includes(q),
      );
    });
  }, [orders, filter, search]);

  const activeSpotlight = filteredOrders.filter((o) => ACTIVE_SET.has(o.status));
  const archiveOrders = filteredOrders.filter((o) => !ACTIVE_SET.has(o.status));

  const addressReady = Boolean(profile.line && profile.city && profile.postalCode);
  const phoneReady = Boolean(profile.phone);

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">
            {profile.name ? `Welcome back, ${profile.name.split(" ")[0]}` : "Orders & Rotation"}
          </h1>
          <p className="mt-1 text-sm text-ink/65">
            Track active deliveries, reorder uniform staples, and steward every piece in your locker.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/shop" className={`h-10 ${tactileBtn(false)}`}>
            <span>Browse catalog</span>
          </Link>
          <Link
            href={sectionLink(baseHref, extraQuery, "support")}
            className={`h-10 ${tactileBtn(true)}`}
          >
            <span>Direct support</span>
          </Link>
        </div>
      </div>

      {/* 4-MODULE STANDING & ACCOUNT HEALTH STRIP (2x2 ON MOBILE, 4-ACROSS ON DESKTOP) */}
      <section
        aria-label="Account summary"
        className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3"
      >
        <div className="flex flex-col justify-between rounded-2xl border border-black/[0.09] bg-white p-3.5 shadow-[0_1px_2px_rgba(14,14,14,0.04)] sm:p-4">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-medium text-ink/60 sm:text-xs">Standing</span>
            <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-white sm:px-2.5 sm:text-[11px]">
              {counts.standingWord}
            </span>
          </div>
          <div className="mt-2.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-bone">
              <div
                className="h-full rounded-full bg-ink transition-all"
                style={{
                  width: `${Math.max(
                    16,
                    Math.min(100, Math.round((nextMilestone.current / nextMilestone.target) * 100)),
                  )}%`,
                }}
              />
            </div>
            <p className="tabular mt-1.5 truncate text-[11px] text-ink/65">{nextMilestone.label}</p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-black/[0.09] bg-white p-3.5 shadow-[0_1px_2px_rgba(14,14,14,0.04)] sm:p-4">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-ink/60 sm:text-xs">Rotation</span>
            <span className="tabular text-[11px] font-medium text-ink/55">
              {counts.activeOrders} active
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-1">
            <p className="tabular font-serif text-xl text-ink sm:text-2xl">
              {counts.piecesOwned}{" "}
              <span className="font-sans text-[11px] font-medium text-ink/60">pcs</span>
            </p>
            <span className="tabular text-[11px] text-ink/60">
              {counts.totalOrders} {counts.totalOrders === 1 ? "order" : "orders"}
            </span>
          </div>
        </div>

        <Link
          href={sectionLink(baseHref, extraQuery, "credit")}
          className="group flex flex-col justify-between rounded-2xl border border-black/[0.09] bg-white p-3.5 shadow-[0_1px_2px_rgba(14,14,14,0.04)] transition hover:border-black/25 sm:p-4"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-ink/60 sm:text-xs">Store credit</span>
            <span className="text-[11px] font-semibold text-ink/65 group-hover:text-ink">
              Wallet →
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-1">
            <p className="tabular font-serif text-xl text-ink sm:text-2xl">
              {formatCents(creditCents)}
            </p>
            <span className="hidden text-[11px] text-ink/55 sm:inline">90d window</span>
          </div>
        </Link>

        <Link
          href={sectionLink(
            baseHref,
            extraQuery,
            counts.openTickets > 0 ? "support" : "reviews",
          )}
          className="group flex flex-col justify-between rounded-2xl border border-black/[0.09] bg-white p-3.5 shadow-[0_1px_2px_rgba(14,14,14,0.04)] transition hover:border-black/25 sm:p-4"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-ink/60 sm:text-xs">Care &amp; rate</span>
            <span className="text-[11px] font-semibold text-ink/65 group-hover:text-ink">
              Open →
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-1">
            <p className="tabular font-serif text-xl text-ink sm:text-2xl">
              {counts.unreviewedCount}{" "}
              <span className="font-sans text-[11px] font-medium text-ink/60">to rate</span>
            </p>
            <span className="tabular text-[11px] text-ink/60">{counts.openTickets} open</span>
          </div>
        </Link>
      </section>

      {/* 12-COLUMN SPLIT WORKSPACE */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT 8 COLUMNS: ORDERS STREAM OR NEW-MEMBER UNIFORM BUILDER */}
        <div className="space-y-4 lg:col-span-8">
          {orders.length > 0 ? (
            <>
              {/* FILTER & SEARCH BAR */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.09] bg-white p-2.5 shadow-[0_1px_2px_rgba(14,14,14,0.03)]">
                <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Order status filter">
                  {(
                    [
                      { id: "all", label: "All", count: orders.length },
                      {
                        id: "active",
                        label: "In progress",
                        count: orders.filter((o) => ACTIVE_SET.has(o.status)).length,
                      },
                      {
                        id: "delivered",
                        label: "Delivered",
                        count: orders.filter((o) => DELIVERED_SET.has(o.status)).length,
                      },
                      {
                        id: "unpaid",
                        label: "Unpaid",
                        count: orders.filter((o) => UNPAID_SET.has(o.status)).length,
                      },
                    ] as const
                  ).map((tab) => {
                    const active = filter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setFilter(tab.id)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                          active
                            ? "bg-ink text-white shadow-xs"
                            : "text-ink/70 hover:bg-bone/70 hover:text-ink"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`tabular rounded-md px-1.5 py-0.2 text-[10px] ${
                            active ? "bg-white/20 text-white" : "bg-black/[0.06] text-ink/65"
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {orders.length > 1 ? (
                  <div className="relative min-w-[190px] flex-1 sm:max-w-[240px]">
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search order or piece…"
                      aria-label="Search orders"
                      className="h-8 w-full rounded-xl border border-black/12 bg-[#F8F7F4] px-3 text-xs text-ink outline-none transition focus:border-ink focus:bg-white"
                    />
                  </div>
                ) : null}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="rounded-2xl border border-black/[0.09] bg-white p-8 text-center">
                  <p className="font-serif text-xl text-ink">No matching orders</p>
                  <p className="mt-1 text-xs text-ink/60">
                    Clear your filter or search term to view all {orders.length} orders.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter("all");
                      setSearch("");
                    }}
                    className={`mt-4 h-9 ${tactileBtn(false)}`}
                  >
                    Show all orders
                  </button>
                </div>
              ) : null}

              {/* ACTIVE / IN-PROGRESS ORDERS WITH EMBEDDED TIMELINE */}
              {activeSpotlight.map((order) => {
                const totalUnits = order.lines.reduce((s, l) => s + l.quantity, 0);
                return (
                  <article
                    key={order._id}
                    className="overflow-hidden rounded-2xl border border-black/[0.11] bg-white shadow-[0_2px_8px_-2px_rgba(14,14,14,0.06)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] bg-bone/45 px-5 py-3.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-sm font-semibold text-ink">
                          {order.reference ?? "Order"}
                        </span>
                        {order.reference ? (
                          <CopyButton text={order.reference} label="Copy ref" />
                        ) : null}
                        <AccountStatusBadge status={order.status} />
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="tabular text-xs text-ink/60">
                          {formatShortDate(order.createdAt)} · {totalUnits}{" "}
                          {totalUnits === 1 ? "piece" : "pieces"}
                        </span>
                        <span className="tabular font-serif text-lg font-medium text-ink">
                          {formatCents(order.totalCents)}
                        </span>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="rounded-xl border border-black/[0.07] bg-[#F8F7F4] p-3.5">
                        <AccountOrderTimeline status={order.status} />
                      </div>

                      <ul className="mt-4 divide-y divide-black/[0.07]">
                        {order.lines.map((line) => {
                          const fallback = catalogMap.get(line.productSlug)?.representative.src;
                          const img =
                            line.image || fallback || "/products/solid-color-t-shirt-black-1.webp";
                          return (
                            <li
                              key={line._id}
                              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                            >
                              <div className="flex min-w-0 items-center gap-3.5">
                                <img
                                  src={img}
                                  alt=""
                                  className="h-14 w-12 shrink-0 rounded-xl border border-black/10 bg-white object-contain p-1"
                                />
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <Link
                                      href={`/product/${line.productSlug}`}
                                      className="truncate text-sm font-semibold text-ink hover:underline"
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
                                    {line.colorName} · Size {line.size} · Qty {line.quantity}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2.5">
                                <span className="tabular text-xs font-semibold text-ink">
                                  {formatCents(line.lineTotalCents)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => reorderLine(line, catalogMap)}
                                  className={`h-8 ${tactileBtn(false)}`}
                                >
                                  Buy again
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.08] pt-3.5">
                        <p className="text-xs text-ink/60">
                          {order.address
                            ? `Courier (${order.deliveryMethod ?? "standard"}): ${order.address.city}, ${order.address.province}`
                            : `Delivery method: ${order.deliveryMethod ?? "standard"}`}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={sectionLink(baseHref, extraQuery, "support", {
                              orderId: order._id,
                            })}
                            className={`h-8 ${tactileBtn(false)}`}
                          >
                            Help with order
                          </Link>
                          <Link
                            href={`/account/orders/${order._id}`}
                            className={`h-8 ${tactileBtn(true)}`}
                          >
                            <span>View receipt</span>
                            <span aria-hidden>→</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* COMPLETED / PAST ORDERS ARCHIVE */}
              {archiveOrders.length > 0 ? (
                <div className="space-y-2.5">
                  {activeSpotlight.length > 0 ? (
                    <h2 className="pt-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink/50">
                      Prior orders
                    </h2>
                  ) : null}
                  {archiveOrders.map((order) => {
                    const totalUnits = order.lines.reduce((s, l) => s + l.quantity, 0);
                    const thumbs = order.lines.slice(0, 3).map(
                      (l) =>
                        l.image ||
                        catalogMap.get(l.productSlug)?.representative.src ||
                        "/products/solid-color-t-shirt-black-1.webp",
                    );
                    const summaryNames = order.lines
                      .map((l) => `${l.productName} (${l.size})`)
                      .join(", ");

                    return (
                      <div
                        key={order._id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/[0.09] bg-white p-4 shadow-[0_1px_2px_rgba(14,14,14,0.03)] transition hover:border-black/25"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div className="flex -space-x-3">
                            {thumbs.map((src, i) => (
                              <img
                                key={`${order._id}-${i}`}
                                src={src}
                                alt=""
                                className="h-14 w-12 rounded-xl border border-black/10 bg-white object-contain p-1 shadow-2xs"
                              />
                            ))}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-sm font-semibold text-ink">
                                {order.reference ?? "Order"}
                              </span>
                              <AccountStatusBadge status={order.status} />
                            </div>
                            <p className="mt-0.5 max-w-md truncate text-xs font-medium text-ink/80">
                              {summaryNames}
                            </p>
                            <p className="tabular mt-0.5 text-[11px] text-ink/55">
                              {formatShortDate(order.createdAt)} · {totalUnits}{" "}
                              {totalUnits === 1 ? "piece" : "pieces"} ·{" "}
                              {order.deliveryMethod ?? "standard"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span className="tabular font-serif text-lg text-ink">
                            {formatCents(order.totalCents)}
                          </span>
                          {order.lines[0] ? (
                            <button
                              type="button"
                              onClick={() => reorderLine(order.lines[0], catalogMap)}
                              className={`h-9 ${tactileBtn(false)}`}
                            >
                              Buy again
                            </button>
                          ) : null}
                          <Link
                            href={`/account/orders/${order._id}`}
                            className={`h-9 ${tactileBtn(true)}`}
                          >
                            Receipt
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {/* ADD TO YOUR ROTATION STRIP — BALANCES COLUMN HEIGHT & MAKES REORDERING 1-TAP */}
              <section className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.03)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-lg tracking-tight text-ink">
                      Add to Your Rotation
                    </h2>
                    <p className="text-xs text-ink/60">
                      3-Packs save 15% with free courier · 5-Packs &amp; Founder&apos;s Packs save
                      20%.
                    </p>
                  </div>
                  <Link href="/shop" className="text-xs font-semibold text-ink/65 hover:text-ink">
                    Full catalog →
                  </Link>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {catalog.map((product) => {
                    const defaultSize = product.sizes.includes("L")
                      ? "L"
                      : (product.sizes[0] ?? "M");
                    return (
                      <div
                        key={product.slug}
                        className="flex items-center gap-3 rounded-xl border border-black/[0.08] bg-[#F8F7F4] p-2.5 transition hover:border-black/20 hover:bg-white"
                      >
                        <Link
                          href={`/product/${product.slug}`}
                          className="h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-black/[0.07] bg-white p-1"
                        >
                          <img
                            src={product.representative.src}
                            alt={product.name}
                            className="h-full w-full object-contain"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/product/${product.slug}`}
                            className="block truncate text-xs font-semibold text-ink hover:underline"
                          >
                            {product.name}
                          </Link>
                          <p className="tabular text-[11px] text-ink/60">
                            {formatMajor(product.price)}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              addCartLine({
                                slug: product.slug,
                                name: product.name,
                                color: product.representative.colorName,
                                size: defaultSize,
                                qty: 1,
                                packSize: 1,
                                packEligible: product.packEligible,
                                unitShelfCents: Math.round(product.price * 100),
                                unitCostCents: Math.round(product.cost * 100),
                                image: product.representative.src,
                              });
                              openBagDrawer();
                            }}
                            className="mt-1 text-[11px] font-semibold text-ink underline underline-offset-4 hover:text-black"
                          >
                            + Add ({defaultSize})
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            /* NEW MEMBER ZERO-ORDER SHOWCASE — ZERO DEAD SPACE */
            <div className="space-y-4">
              <div className="rounded-2xl border border-black/[0.09] bg-white p-6 shadow-[0_1px_3px_rgba(14,14,14,0.04)]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-xl">
                    <span className="inline-flex items-center rounded-full bg-bone px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                      Your locker is ready
                    </span>
                    <h2 className="mt-2.5 font-serif text-2xl tracking-tight text-ink">
                      Start your One Body Temple rotation
                    </h2>
                    <p className="mt-1.5 text-sm leading-6 text-ink/70">
                      Every order placed on your account tracks live from packing to your door,
                      unlocks 1-tap verified ratings, and builds toward Returning and Loyal
                      standing. Orders over R 1,800 earn R 150 store credit for your next drop.
                    </p>
                  </div>
                  <Link href="/shop" className={`h-10 shrink-0 ${tactileBtn(true)}`}>
                    <span>Explore full shop</span>
                    <span aria-hidden>→</span>
                  </Link>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  {catalog.map((product) => {
                    const activeColor =
                      pickedColorBySlug[product.slug] ?? product.representative.colorName;
                    const variant =
                      product.variants.find((v) => v.colorName === activeColor) ??
                      product.variants[0];
                    const imgSrc = variant?.src ?? product.representative.src;
                    const defaultSize = product.sizes.includes("L")
                      ? "L"
                      : (product.sizes[0] ?? "M");

                    return (
                      <div
                        key={product.slug}
                        className="flex flex-col justify-between rounded-2xl border border-black/[0.09] bg-[#F8F7F4] p-3.5 transition hover:border-black/25 hover:bg-white"
                      >
                        <div>
                          <Link
                            href={`/product/${product.slug}`}
                            className="block aspect-[4/5] overflow-hidden rounded-xl border border-black/[0.06] bg-white p-3"
                          >
                            <img
                              src={imgSrc}
                              alt={product.name}
                              className="h-full w-full object-contain transition duration-300 hover:scale-[1.03]"
                            />
                          </Link>

                          <div className="mt-3 flex items-start justify-between gap-2">
                            <div>
                              <Link
                                href={`/product/${product.slug}`}
                                className="text-sm font-semibold text-ink hover:underline"
                              >
                                {product.name}
                              </Link>
                              <p className="text-[11px] text-ink/55">
                                {activeColor}
                                {product.packEligible ? " · 3 & 5-Pack eligible" : ""}
                              </p>
                            </div>
                            <span className="tabular text-sm font-semibold text-ink">
                              {formatMajor(product.price)}
                            </span>
                          </div>

                          <div className="mt-2.5 flex items-center gap-1.5">
                            {product.variants.map((v) => {
                              const selected = v.colorName === activeColor;
                              return (
                                <button
                                  key={v.colorId}
                                  type="button"
                                  onClick={() =>
                                    setPickedColorBySlug((prev) => ({
                                      ...prev,
                                      [product.slug]: v.colorName,
                                    }))
                                  }
                                  aria-label={`${product.name} in ${v.colorName}`}
                                  className={`h-4 w-4 rounded-full border transition ${
                                    selected
                                      ? "scale-110 border-ink ring-2 ring-ink/25"
                                      : "border-black/20"
                                  }`}
                                  style={{ backgroundColor: v.accent }}
                                />
                              );
                            })}
                          </div>
                        </div>

                        <div className="mt-3.5 grid grid-cols-2 gap-1.5">
                          <Link
                            href={`/product/${product.slug}`}
                            className={`h-8 ${tactileBtn(false)}`}
                          >
                            Details
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              addCartLine({
                                slug: product.slug,
                                name: product.name,
                                color: activeColor,
                                size: defaultSize,
                                qty: 1,
                                packSize: 1,
                                packEligible: product.packEligible,
                                unitShelfCents: Math.round(product.price * 100),
                                unitCostCents: Math.round(product.cost * 100),
                                image: imgSrc,
                              });
                              openBagDrawer();
                            }}
                            className={`h-8 ${tactileBtn(true)}`}
                          >
                            + Bag ({defaultSize})
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT 4 COLUMNS: ROTATION/EXCHANGE, EKKLESIA DISPATCH, DIRECT SUPPORT & SETUP */}
        <aside className="space-y-4 lg:col-span-4">
          {/* LIVE EKKLESIA DISPATCH FROM ONE BODY TEMPLE */}
          <section
            className="relative overflow-hidden rounded-2xl p-5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_24px_-12px_rgba(14,14,14,0.35)]"
            style={{
              background:
                "linear-gradient(145deg, #0E0E0E 0%, #1F1C19 52%, #433D36 96%, #746C61 140%)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-white/14 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white ring-1 ring-white/20">
                Ekklesia Dispatch
              </span>
              <Link
                href={sectionLink(baseHref, extraQuery, "ekklesia")}
                className="text-[11px] font-semibold text-white/75 hover:text-white"
              >
                Open room →
              </Link>
            </div>

            {posts[0] ? (
              <>
                <h2 className="mt-2.5 font-serif text-base leading-snug tracking-tight text-white">
                  {posts[0].title}
                </h2>
                <p className="mt-1.5 line-clamp-3 text-xs leading-5 text-white/75">
                  {posts[0].body}
                </p>
                {posts[0].code ? (
                  <div className="mt-3">
                    <CopyCode
                      code={posts[0].code}
                      discountPercent={posts[0].discountPercent}
                    />
                  </div>
                ) : null}
              </>
            ) : (
              <>
                <h2 className="mt-2.5 font-serif text-base leading-snug tracking-tight text-white">
                  &ldquo;Your body is a temple. Honor it through how you live.&rdquo;
                </h2>
                <p className="mt-1.5 text-xs leading-5 text-white/75">
                  Daily scripture reflections, private drop codes, and member notes live inside
                  Ekklesia.
                </p>
              </>
            )}
          </section>

          {/* DIRECT SUPPORT INBOX PULSE */}
          <section className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg tracking-tight text-ink">Direct Support</h2>
              <Link
                href={sectionLink(baseHref, extraQuery, "support")}
                className="text-xs font-semibold text-ink/65 hover:text-ink"
              >
                {tickets.length > 0 ? "View thread →" : "Open chat →"}
              </Link>
            </div>

            {tickets[0] ? (
              <div className="mt-3 rounded-xl border border-black/[0.08] bg-[#F8F7F4] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-ink">{tickets[0].subject}</p>
                  <AccountStatusBadge status={tickets[0].status} />
                </div>
                {tickets[0].messages[tickets[0].messages.length - 1] ? (
                  <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-ink/70">
                    <strong className="font-semibold text-ink">
                      {tickets[0].messages[tickets[0].messages.length - 1].author === "customer"
                        ? "You: "
                        : "OBT Desk: "}
                    </strong>
                    {tickets[0].messages[tickets[0].messages.length - 1].body}
                  </p>
                ) : null}
                <Link
                  href={sectionLink(baseHref, extraQuery, "support")}
                  className={`mt-3 h-8 w-full ${tactileBtn(true)}`}
                >
                  Reply in Support
                </Link>
              </div>
            ) : (
              <>
                <p className="mt-1 text-xs leading-5 text-ink/65">
                  Need a size swap, courier update, or order help? Speak directly with our team.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  <Link
                    href={sectionLink(baseHref, extraQuery, "support", {
                      topic: "Size & fit assistance",
                    })}
                    className={`h-8 ${tactileBtn(false)}`}
                  >
                    Size &amp; fit
                  </Link>
                  <Link
                    href={sectionLink(baseHref, extraQuery, "support", {
                      topic: "Order & delivery check",
                    })}
                    className={`h-8 ${tactileBtn(true)}`}
                  >
                    Message desk
                  </Link>
                </div>
              </>
            )}
          </section>

          {picks.length > 0 ? (
            <section className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg tracking-tight text-ink">Your Rotation</h2>
                <Link
                  href={sectionLink(baseHref, extraQuery, "reviews")}
                  className="text-xs font-semibold text-ink/65 hover:text-ink"
                >
                  Rate pieces →
                </Link>
              </div>

              <ul className="mt-3 divide-y divide-black/[0.07]">
                {picks.slice(0, 4).map((item) => (
                  <li
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt=""
                          className="h-10 w-8 shrink-0 rounded-lg border border-black/10 bg-white object-contain p-0.5"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink">{item.name}</p>
                        <p className="truncate text-[11px] text-ink/60">
                          {item.color} · {item.size}
                        </p>
                      </div>
                    </div>

                    {item.existing ? (
                      <span className="tabular shrink-0 rounded-md bg-bone px-2 py-0.5 text-[11px] font-semibold text-ink">
                        {item.existing.rating} ★
                      </span>
                    ) : (
                      <Link
                        href={sectionLink(baseHref, extraQuery, "reviews")}
                        className={`h-7 shrink-0 ${tactileBtn(false)}`}
                      >
                        Rate
                      </Link>
                    )}
                  </li>
                ))}
              </ul>

              <div className="mt-3.5 border-t border-black/[0.08] pt-3">
                <Link
                  href={sectionLink(baseHref, extraQuery, "exchange")}
                  className="flex items-center justify-between rounded-xl bg-bone/65 px-3 py-2 text-xs font-semibold text-ink transition hover:bg-bone"
                >
                  <span>Resell or swap size · OBT Exchange</span>
                  <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink/70">
                    Soon
                  </span>
                </Link>
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg tracking-tight text-ink">
                  Express Checkout &amp; Exchange
                </h2>
                <Link
                  href={sectionLink(baseHref, extraQuery, "profile")}
                  className="text-xs font-semibold text-ink/65 hover:text-ink"
                >
                  Setup →
                </Link>
              </div>
              <ul className="mt-3 space-y-2 text-xs">
                <li className="flex items-center justify-between rounded-xl bg-[#F8F7F4] px-3 py-2">
                  <span className="text-ink/75">Courier street address</span>
                  <span className="font-semibold text-ink">
                    {addressReady ? `${profile.city}, ${profile.province}` : "Not saved yet"}
                  </span>
                </li>
                <li className="flex items-center justify-between rounded-xl bg-[#F8F7F4] px-3 py-2">
                  <span className="text-ink/75">Courier mobile number</span>
                  <span className="tabular font-semibold text-ink">
                    {phoneReady ? profile.phone : "Add phone"}
                  </span>
                </li>
              </ul>

              <Link
                href={sectionLink(baseHref, extraQuery, "exchange")}
                className="mt-3 flex items-center justify-between rounded-xl bg-bone/65 px-3 py-2 text-xs font-semibold text-ink transition hover:bg-bone"
              >
                <span>OBT Exchange · Member resale</span>
                <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink/70">
                  Soon
                </span>
              </Link>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
