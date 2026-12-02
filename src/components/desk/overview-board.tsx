"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getAllProducts } from "@/data/products";
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChannelRing,
  CountryMap,
  EngagementRadar,
  FunnelChart,
  OrdersDonut,
  ProvinceSmallMultiples,
  RankedBars,
  RevenueBandChart,
  RevenueConversionLine,
  SolidArcGauge,
  Sparkline,
  TicketCalendarHeatmap,
  type DualAxisPoint,
  type ProvinceSeries,
  type RevenueDayPoint,
} from "@/components/ui/charts";
import { Segmented } from "@/components/desk/ui/primitives";
import { DeskRefresh } from "./desk-refresh";
import { deltaMeta, normalizeOrderedSteps, steepestDropOff, type FunnelStep } from "@/lib/desk-metrics";
import { formatCents, formatDay } from "@/lib/format";

export type OverviewMetricCell = {
  key: string;
  label: string;
  value: string;
  currentNumeric: number;
  previousNumeric: number | null;
  series: number[];
  dayLabels: string[];
  formatPoint: "cents" | "int" | "percent";
};

export type OverviewProductRow = {
  slug: string;
  name: string;
  image?: string;
  views: number;
  dwellSeconds: number;
  cartRatePct: number;
  cartAdds: number;
  revenueCents: number;
  costCents: number;
  marginCents: number;
  marginPct: number;
  qty: number;
  topColor: string | null;
  topPhotoIndex: number | null;
  avgScrollPct: number | null;
};

export type OverviewCampaignRow = {
  source: string;
  medium: string;
  campaign: string;
  orders: number;
  revenueCents: number;
};

export type OverviewModel = {
  title: string;
  dateRangeLabel: string;
  days: 7 | 30 | 90;
  analyticsAvailable: boolean;
  analyticsNotice?: string;
  metrics: OverviewMetricCell[];
  revenueSeries: RevenueDayPoint[];
  hasPreviousRevenue: boolean;
  revenueDeltaText: string;
  paidOrdersCount: number;
  peakDay: { day: string; cents: number; orders: number } | null;
  statusCounts: {
    pending_payment: number;
    paid: number;
    packing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    refund_needed: number;
  };
  dualSeries: DualAxisPoint[];
  avgConversionPct: number;
  funnel: FunnelStep[];
  products: OverviewProductRow[];
  interactionMix: {
    productViews: number;
    galleryMoves: number;
    variantPicks: number;
    packPicks: number;
    cartAdds: number;
  };
  customerEconomics: {
    customerCount: number;
    repeatRatePct: number;
    itemsPerOrder: number;
    medianPaymentHours: number | null;
    lossRatePct: number;
    newCustomerCents: number;
    returningCustomerCents: number;
  };
  provinces: ProvinceSeries[];
  campaigns: OverviewCampaignRow[];
  channels: { source: string; people: number; sharePct: number }[];
  totalVisitors: number;
  radar: {
    source: string;
    people: number;
    axes: { pages: number; views: number; cart: number; orders: number; share: number };
  }[];
  countries: { code: string; name: string; visitors: number }[];
  pages: { path: string; views: number; sharePct: number }[];
  support: {
    opened: number;
    firstReplyMinutes: number | null;
    slowestFirstReplyMinutes: number | null;
    measuredTickets: number;
    closeHours: number | null;
    slowestCloseHours: number | null;
    closedMeasured: number;
    autoAnswered: number;
    messagesPerTicket: number | null;
    oldest: { id: string; subject: string; hours: number; status: string } | null;
    busiestHours: number[];
    calendar26Weeks: { day: string; count: number; future?: boolean }[];
  };
  affiliateFunnel: FunnelStep[] | null;
};

const CATALOG_THUMB_LOOKUP = (() => {
  const bySlug = new Map<string, string>();
  const byName = new Map<string, string>();
  for (const p of getAllProducts()) {
    bySlug.set(p.slug, p.representative.src);
    bySlug.set(p.slug.toLowerCase(), p.representative.src);
    byName.set(p.name.toLowerCase(), p.representative.src);
  }
  return { bySlug, byName };
})();

function resolveProductThumb(row: { slug: string; name: string; image?: string }) {
  if (row.image) return row.image;
  return (
    CATALOG_THUMB_LOOKUP.bySlug.get(row.slug) ??
    CATALOG_THUMB_LOOKUP.bySlug.get(row.slug.toLowerCase()) ??
    CATALOG_THUMB_LOOKUP.byName.get(row.name.toLowerCase()) ??
    "/products/solid-color-t-shirt-black-1.webp"
  );
}

function formatSparkPoint(value: number, mode: OverviewMetricCell["formatPoint"]) {
  if (mode === "cents") return formatCents(value);
  if (mode === "percent") return `${value.toFixed(value % 1 === 0 ? 0 : 1)}%`;
  return String(Math.round(value));
}

function DeltaChip({ current, previous }: { current: number; previous: number | null }) {
  const meta = deltaMeta(current, previous);
  const cls =
    meta.tone === "positive"
      ? "bg-[#F0FDF4] text-[#166534] ring-1 ring-inset ring-[#BBF7D0]"
      : meta.tone === "negative"
        ? "bg-[#FEF2F2] text-[#991B1B] ring-1 ring-inset ring-[#FECACA]"
        : "bg-[#F4F4F1] text-[#6E6E6E]";
  return (
    <span className={`tabular inline-flex items-center rounded-[5px] px-1.5 py-0.5 text-[11px] font-medium ${cls}`}>
      {meta.text}
    </span>
  );
}

type ProductSortKey = "views" | "dwell" | "cartRate" | "revenue" | "margin";

export function OverviewBoard({
  model,
  live,
  renderedAt,
}: {
  model: OverviewModel;
  live?: boolean;
  renderedAt?: string;
}) {
  const [cellHover, setCellHover] = useState<Record<string, number | null>>({});
  const [hoveredFunnelStage, setHoveredFunnelStage] = useState<
    (FunnelStep & { index: number; continuationPct: number }) | null
  >(null);
  const [hoveredAffStage, setHoveredAffStage] = useState<
    (FunnelStep & { index: number; continuationPct: number }) | null
  >(null);
  const [productSort, setProductSort] = useState<{ key: ProductSortKey; dir: "desc" | "asc" }>({
    key: "revenue",
    dir: "desc",
  });
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);

  const normalizedFunnel = useMemo(() => normalizeOrderedSteps(model.funnel), [model.funnel]);
  const dropOff = useMemo(() => steepestDropOff(normalizedFunnel), [normalizedFunnel]);

  const normalizedAffFunnel = useMemo(
    () => (model.affiliateFunnel ? normalizeOrderedSteps(model.affiliateFunnel) : null),
    [model.affiliateFunnel],
  );

  const sortedProducts = useMemo(() => {
    const copy = [...model.products];
    copy.sort((a, b) => {
      const pick = (row: OverviewProductRow) => {
        switch (productSort.key) {
          case "views":
            return row.views;
          case "dwell":
            return row.dwellSeconds;
          case "cartRate":
            return row.cartRatePct;
          case "margin":
            return row.marginCents;
          case "revenue":
          default:
            return row.revenueCents;
        }
      };
      return productSort.dir === "desc" ? pick(b) - pick(a) : pick(a) - pick(b);
    });
    return copy;
  }, [model.products, productSort]);

  const biggestProductDropOff = useMemo(() => {
    const withViews = model.products.filter((p) => p.views > 0);
    if (withViews.length === 0) return null;
    const sorted = [...withViews].sort((a, b) => a.cartRatePct - b.cartRatePct);
    return sorted[0];
  }, [model.products]);

  const donutSlices = useMemo(
    () => [
      { key: "paid", label: "Paid", value: model.statusCounts.paid, color: "var(--chart-1)" },
      { key: "packing", label: "Packing", value: model.statusCounts.packing, color: "var(--chart-4)" },
      { key: "shipped", label: "Shipped", value: model.statusCounts.shipped, color: "var(--chart-3)" },
      { key: "delivered", label: "Delivered", value: model.statusCounts.delivered, color: "var(--chart-2)" },
      { key: "pending_payment", label: "Awaiting", value: model.statusCounts.pending_payment, color: "var(--chart-5)" },
      {
        key: "lost",
        label: "Cancelled / refund",
        value: model.statusCounts.cancelled + model.statusCounts.refund_needed,
        color: "#A8A8A2",
      },
    ],
    [model.statusCounts],
  );

  const recognisedTotal =
    model.statusCounts.paid +
    model.statusCounts.packing +
    model.statusCounts.shipped +
    model.statusCounts.delivered;
  const waitingTotal = model.statusCounts.pending_payment;
  const totalStatusCount = donutSlices.reduce((s, x) => s + x.value, 0);
  const lostPct =
    totalStatusCount > 0
      ? Math.round(
          ((model.statusCounts.cancelled + model.statusCounts.refund_needed) / totalStatusCount) * 100,
        )
      : 0;

  // Top 5 South African provinces (always 5 so index 0 spans 2 cols in a clean 3x2 grid)
  const topFiveProvinces = useMemo(() => {
    const sorted = [...model.provinces].sort((a, b) => b.cents - a.cents);
    return sorted.slice(0, 5);
  }, [model.provinces]);

  const maxViews = Math.max(...model.products.map((p) => p.views), 1);
  const maxDwell = Math.max(...model.products.map((p) => p.dwellSeconds), 1);
  const maxCartRate = Math.max(...model.products.map((p) => p.cartRatePct), 1);
  const maxProdRev = Math.max(...model.products.map((p) => p.revenueCents), 1);
  const maxCampRev = Math.max(...model.campaigns.map((c) => c.revenueCents), 1);

  const totalNewVsRet =
    model.customerEconomics.newCustomerCents + model.customerEconomics.returningCustomerCents;
  const newSharePct =
    totalNewVsRet > 0
      ? Math.round((model.customerEconomics.newCustomerCents / totalNewVsRet) * 100)
      : 0;

  // Top busiest hours for Band 5 TicketCalendar footer
  const busiestHourChips = useMemo(() => {
    const entries = model.support.busiestHours
      .map((count, hour) => ({ hour, count }))
      .filter((e) => e.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);
    return entries;
  }, [model.support.busiestHours]);

  const toggleSort = (key: ProductSortKey) => {
    setProductSort((prev) =>
      prev.key === key ? { key, dir: prev.dir === "desc" ? "asc" : "desc" } : { key, dir: "desc" },
    );
  };

  return (
    <div className="space-y-5">
      {/* Header: h1 + active date range label + 7D|30D|90D URL switcher + Refresh */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-serif text-[32px] leading-tight tracking-tight text-[#161616]">
            {model.title}
          </h1>
          <span className="tabular text-[13px] font-medium text-[#5C5C5C]">
            {model.dateRangeLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {live ? (
            <>
              <Segmented
                value={String(model.days)}
                options={[
                  { value: "7", label: "7D", href: "/admin?days=7" },
                  { value: "30", label: "30D", href: "/admin?days=30" },
                  { value: "90", label: "90D", href: "/admin?days=90" },
                ]}
              />
              <DeskRefresh renderedAt={renderedAt} />
            </>
          ) : (
            <span className="rounded-[6px] border border-[#E4E4E0] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#5C5C5C]">
              Deterministic QA fixture · {model.days}D
            </span>
          )}
        </div>
      </header>

      {!model.analyticsAvailable && model.analyticsNotice ? (
        <div className="rounded-[8px] border border-[#E4E4E0] bg-white px-4 py-2.5 text-[12.5px] text-[#5C5C5C]">
          {model.analyticsNotice}
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* BAND 1 — Commercial Pulse                                           */}
      {/* =================================================================== */}
      <Card>
        <CardContent className="px-0 py-0">
          <div className="grid grid-cols-2 gap-px bg-[#E4E4E0] sm:grid-cols-2 xl:grid-cols-5">
            {model.metrics.map((cell, index) => {
              const hoveredIdx = cellHover[cell.key] ?? null;
              const isHovering =
                hoveredIdx !== null &&
                cell.series[hoveredIdx] !== undefined;
              const activeHeadline = isHovering
                ? formatSparkPoint(cell.series[hoveredIdx] ?? 0, cell.formatPoint)
                : cell.value;
              const activeDayLabel =
                isHovering && cell.dayLabels[hoveredIdx]
                  ? formatDay(cell.dayLabels[hoveredIdx])
                  : null;
              const spanCls = index === 0 ? "col-span-2 sm:col-span-2 xl:col-span-1" : "";

              return (
                <div
                  key={cell.key}
                  className={`flex flex-col justify-between bg-white px-4 py-3 ${spanCls}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] font-medium text-[#5C5C5C]">
                      {cell.label}
                    </span>
                    {activeDayLabel ? (
                      <span className="tabular rounded-[5px] bg-[#F4F4F1] px-1.5 py-0.5 text-[11px] font-medium text-[#161616]">
                        {activeDayLabel}
                      </span>
                    ) : (
                      <DeltaChip current={cell.currentNumeric} previous={cell.previousNumeric} />
                    )}
                  </div>

                  <p className="tabular mt-1.5 text-[22px] font-semibold leading-7 tracking-tight text-[#161616]">
                    {activeHeadline}
                  </p>

                  <div className="mt-1.5">
                    <Sparkline
                      values={cell.series}
                      hoveredIndex={hoveredIdx}
                      onHoverIndex={(idx) =>
                        setCellHover((prev) => ({ ...prev, [cell.key]: idx }))
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid items-stretch gap-4 xl:grid-cols-12">
        <Card className="h-full xl:col-span-8">
          <CardHeader>
            <CardTitle>Recognised revenue</CardTitle>
            <CardAction>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--chart-1)]" />
                <span>Current</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#161616]/25" />
                <span>Prior {model.days}D</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3 bg-[var(--chart-3)]" />
                <span>Trend</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[var(--chart-4)]/45" />
                <span>Orders</span>
              </span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <RevenueBandChart
              data={model.revenueSeries}
              hasPrevious={model.hasPreviousRevenue}
            />
          </CardContent>
          <CardFooter>
            <span className="tabular">
              {model.revenueDeltaText} · {model.paidOrdersCount}{" "}
              {model.paidOrdersCount === 1 ? "recognised order" : "recognised orders"}
            </span>
            <span className="tabular">
              {model.peakDay
                ? `Peak ${formatDay(model.peakDay.day)} (${formatCents(model.peakDay.cents)})`
                : "Peak day: R0"}
            </span>
          </CardFooter>
        </Card>

        <Card className="h-full xl:col-span-4">
          <CardHeader>
            <CardTitle>Orders by status</CardTitle>
            <CardAction>
              <span className="tabular">{model.days}D</span>
            </CardAction>
          </CardHeader>
          <CardContent className="justify-between gap-4">
            <OrdersDonut slices={donutSlices} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-[#E4E4E0] pt-3 text-[12px]">
              {donutSlices.map((slice) => (
                <div key={slice.key} className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-[#5C5C5C]">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate">{slice.label}</span>
                  </span>
                  <span className="tabular font-semibold text-[#161616]">{slice.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
          <CardFooter>
            <span className="tabular">{recognisedTotal} recognised</span>
            <span className="tabular">
              {waitingTotal} waiting · {lostPct}% lost
            </span>
          </CardFooter>
        </Card>
      </div>

      {/* =================================================================== */}
      {/* BAND 2 — Conversion Journey                                         */}
      {/* =================================================================== */}
      <div className="grid items-stretch gap-4 xl:grid-cols-12">
        <Card className="h-full xl:col-span-5">
          <CardHeader>
            <CardTitle>Revenue vs conversion</CardTitle>
            <CardAction>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--chart-1)]" />
                <span>Revenue</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--chart-3)]" />
                <span>Visit to paid %</span>
              </span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <RevenueConversionLine data={model.dualSeries} />
          </CardContent>
          <CardFooter>
            <span className="tabular">
              Window conversion {model.avgConversionPct.toFixed(1)}%
            </span>
            <span className="tabular">
              {model.paidOrdersCount} paid of {model.totalVisitors} visitors
            </span>
          </CardFooter>
        </Card>

        <Card className="h-full xl:col-span-7">
          <CardHeader>
            <CardTitle>Conversion funnel</CardTitle>
            <CardAction>
              <span>Strictly ordered people</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <FunnelChart
              steps={normalizedFunnel}
              layers={3}
              color="var(--chart-1)"
              onHoverStep={setHoveredFunnelStage}
            />
          </CardContent>
          <CardFooter>
            {hoveredFunnelStage ? (
              <>
                <span className="tabular font-medium text-[#161616]">
                  {hoveredFunnelStage.label}: {hoveredFunnelStage.ordered} ordered (
                  {hoveredFunnelStage.raw} raw) · {hoveredFunnelStage.continuationPct}% step retention
                </span>
                <span className="tabular">
                  Prior:{" "}
                  {hoveredFunnelStage.previousOrdered !== null &&
                  hoveredFunnelStage.previousOrdered !== undefined
                    ? deltaMeta(hoveredFunnelStage.ordered, hoveredFunnelStage.previousOrdered).text
                    : "No prior"}
                </span>
              </>
            ) : (
              <>
                <span>
                  {dropOff
                    ? `Steepest drop-off: ${dropOff.from} to ${dropOff.to} (-${dropOff.dropPct}%)`
                    : "No step drop-off recorded yet"}
                </span>
                <span className="tabular">Hover any stage for raw count</span>
              </>
            )}
          </CardFooter>
        </Card>
      </div>

      {/* =================================================================== */}
      {/* BAND 3 — Catalogue, Customer Economics & Attribution                */}
      {/* =================================================================== */}
      <Card>
        <CardHeader>
          <CardTitle>Catalogue performance</CardTitle>
          <CardAction>
            {biggestProductDropOff ? (
              <span className="rounded-[6px] bg-[#FFFBEB] px-2 py-0.5 text-[11.5px] font-medium text-[#92400E] ring-1 ring-inset ring-[#FDE68A]">
                Biggest drop-off: {biggestProductDropOff.name} ({biggestProductDropOff.cartRatePct}% cart rate)
              </span>
            ) : (
              <span>Click a product row for engagement detail</span>
            )}
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-y border-[#E4E4E0] bg-[#FAFAF8] text-[11.5px] font-medium text-[#5C5C5C]">
                  <th className="sticky left-0 z-10 bg-[#FAFAF8] py-2.5 pl-5 pr-3">Product</th>
                  <th className="px-3 py-2.5">
                    <button type="button" onClick={() => toggleSort("views")} className="hover:text-[#161616]">
                      Views {productSort.key === "views" ? (productSort.dir === "desc" ? "↓" : "↑") : ""}
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button type="button" onClick={() => toggleSort("dwell")} className="hover:text-[#161616]">
                      Dwell {productSort.key === "dwell" ? (productSort.dir === "desc" ? "↓" : "↑") : ""}
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button type="button" onClick={() => toggleSort("cartRate")} className="hover:text-[#161616]">
                      Cart rate {productSort.key === "cartRate" ? (productSort.dir === "desc" ? "↓" : "↑") : ""}
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button type="button" onClick={() => toggleSort("revenue")} className="hover:text-[#161616]">
                      Revenue {productSort.key === "revenue" ? (productSort.dir === "desc" ? "↓" : "↑") : ""}
                    </button>
                  </th>
                  <th className="py-2.5 pl-3 pr-5 text-right">
                    <button type="button" onClick={() => toggleSort("margin")} className="hover:text-[#161616]">
                      Margin {productSort.key === "margin" ? (productSort.dir === "desc" ? "↓" : "↑") : ""}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E0]">
                {sortedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-[#6E6E6E]">
                      0 catalogue items
                    </td>
                  </tr>
                ) : (
                  sortedProducts.flatMap((row) => {
                    const isOpen = expandedSlug === row.slug;
                    const thumb = resolveProductThumb(row);
                    const items = [
                      <tr
                        key={row.slug}
                        onClick={() => setExpandedSlug(isOpen ? null : row.slug)}
                        className="cursor-pointer bg-white transition-colors hover:bg-[#FAFAF8]"
                      >
                        <td className="sticky left-0 z-10 bg-inherit py-2.5 pl-5 pr-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={thumb}
                              alt={row.name}
                              width={32}
                              height={40}
                              className="h-[40px] w-[32px] shrink-0 rounded-[4px] border border-[#E4E4E0] bg-white object-contain"
                            />
                            <div className="min-w-0">
                              <Link
                                href={`/product/${row.slug}`}
                                onClick={(e) => e.stopPropagation()}
                                className="block truncate font-medium text-[#161616] hover:underline"
                              >
                                {row.name}
                              </Link>
                              <span className="tabular text-[11px] text-[#6E6E6E]">
                                {row.qty} {row.qty === 1 ? "unit" : "units"} sold
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="w-28 space-y-1">
                            <span className="tabular text-[12.5px] font-medium text-[#161616]">
                              {row.views}
                            </span>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[#F4F4F1]">
                              <div
                                className="h-full rounded-full bg-[#161616]"
                                style={{ width: `${Math.round((row.views / maxViews) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="w-24 space-y-1">
                            <span className="tabular text-[12.5px] text-[#161616]">
                              {row.dwellSeconds}s
                            </span>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[#F4F4F1]">
                              <div
                                className="h-full rounded-full bg-[#6E6E6E]"
                                style={{ width: `${Math.round((row.dwellSeconds / maxDwell) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="w-24 space-y-1">
                            <span className="tabular text-[12.5px] text-[#161616]">
                              {row.cartRatePct}%
                            </span>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[#F4F4F1]">
                              <div
                                className="h-full rounded-full bg-[var(--chart-1)]"
                                style={{ width: `${Math.round((row.cartRatePct / maxCartRate) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="w-32 space-y-1">
                            <span className="tabular font-medium text-[#161616]">
                              {formatCents(row.revenueCents)}
                            </span>
                            <div className="h-1.5 overflow-hidden rounded-full bg-[#F4F4F1]">
                              <div
                                className="h-full rounded-full bg-[var(--chart-3)]"
                                style={{ width: `${Math.round((row.revenueCents / maxProdRev) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 pl-3 pr-5 text-right">
                          <span className="inline-flex items-center gap-2 tabular">
                            <span className="rounded-[5px] bg-[#F0FDF4] px-1.5 py-0.5 text-[11.5px] font-medium text-[#166534]">
                              {row.marginPct}%
                            </span>
                            <span className="font-medium text-[#161616]">
                              {formatCents(row.marginCents)}
                            </span>
                          </span>
                        </td>
                      </tr>,
                    ];

                    if (isOpen) {
                      items.push(
                        <tr key={`${row.slug}-drawer`} className="bg-[#FAFAF8]">
                          <td colSpan={6} className="px-5 py-3">
                            <div className="grid grid-cols-2 gap-3 text-[12px] sm:grid-cols-4">
                              <div className="rounded-[8px] border border-[#E4E4E0] bg-white px-3 py-2">
                                <p className="text-[#6E6E6E]">Top variant colour</p>
                                <p className="mt-0.5 font-semibold text-[#161616]">
                                  {row.topColor ?? "Black"}
                                </p>
                              </div>
                              <div className="rounded-[8px] border border-[#E4E4E0] bg-white px-3 py-2">
                                <p className="text-[#6E6E6E]">Most-viewed photo</p>
                                <p className="tabular mt-0.5 font-semibold text-[#161616]">
                                  Shot #{row.topPhotoIndex ?? 1}
                                </p>
                              </div>
                              <div className="rounded-[8px] border border-[#E4E4E0] bg-white px-3 py-2">
                                <p className="text-[#6E6E6E]">Avg dwell / scroll</p>
                                <p className="tabular mt-0.5 font-semibold text-[#161616]">
                                  {row.dwellSeconds}s · {row.avgScrollPct ?? 0}% depth
                                </p>
                              </div>
                              <div className="rounded-[8px] border border-[#E4E4E0] bg-white px-3 py-2">
                                <p className="text-[#6E6E6E]">Snapshotted COGS</p>
                                <p className="tabular mt-0.5 font-semibold text-[#161616]">
                                  {formatCents(row.costCents)} ({row.cartAdds} cart adds)
                                </p>
                              </div>
                            </div>
                          </td>
                        </tr>,
                      );
                    }
                    return items;
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
        <CardFooter>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="tabular rounded-[5px] bg-white px-2 py-0.5 ring-1 ring-[#E4E4E0]">
              {model.interactionMix.productViews} product views
            </span>
            <span className="tabular rounded-[5px] bg-white px-2 py-0.5 ring-1 ring-[#E4E4E0]">
              {model.interactionMix.galleryMoves} photo swipes
            </span>
            <span className="tabular rounded-[5px] bg-white px-2 py-0.5 ring-1 ring-[#E4E4E0]">
              {model.interactionMix.variantPicks} colour picks
            </span>
            <span className="tabular rounded-[5px] bg-white px-2 py-0.5 ring-1 ring-[#E4E4E0]">
              {model.interactionMix.packPicks} pack picks
            </span>
            <span className="tabular rounded-[5px] bg-white px-2 py-0.5 ring-1 ring-[#E4E4E0]">
              {model.interactionMix.cartAdds} cart adds
            </span>
          </div>
          <span>Historical margin uses snapshotted line cost</span>
        </CardFooter>
      </Card>

      {/* CustomersMoneyStrip (6 hairline cells) */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] bg-[#E4E4E0] ring-1 ring-[#E4E4E0] sm:grid-cols-3 xl:grid-cols-6">
        <div className="bg-white px-4 py-3">
          <p className="text-[11.5px] font-medium text-[#5C5C5C]">Customers</p>
          <p className="tabular mt-1 text-[19px] font-semibold text-[#161616]">
            {model.customerEconomics.customerCount}
          </p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="text-[11.5px] font-medium text-[#5C5C5C]">Repeat buyers</p>
          <p className="tabular mt-1 text-[19px] font-semibold text-[#161616]">
            {model.customerEconomics.repeatRatePct}%
          </p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="text-[11.5px] font-medium text-[#5C5C5C]">Items / order</p>
          <p className="tabular mt-1 text-[19px] font-semibold text-[#161616]">
            {model.customerEconomics.itemsPerOrder.toFixed(1)}
          </p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="text-[11.5px] font-medium text-[#5C5C5C]">Median to pay</p>
          <p className="tabular mt-1 text-[19px] font-semibold text-[#161616]">
            {model.customerEconomics.medianPaymentHours === null
              ? "None"
              : model.customerEconomics.medianPaymentHours < 1
                ? `${Math.max(1, Math.round(model.customerEconomics.medianPaymentHours * 60))}m`
                : `${model.customerEconomics.medianPaymentHours.toFixed(1)}h`}
          </p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="text-[11.5px] font-medium text-[#5C5C5C]">Lost orders</p>
          <p className="tabular mt-1 text-[19px] font-semibold text-[#161616]">
            {model.customerEconomics.lossRatePct}%
          </p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="text-[11.5px] font-medium text-[#5C5C5C]">New vs returning</p>
          <div className="mt-2 flex items-center gap-2.5">
            <div className="flex h-2.5 flex-1 overflow-hidden rounded-full bg-[#F4F4F1]">
              {totalNewVsRet > 0 ? (
                <>
                  <div
                    className="h-full bg-[var(--chart-1)]"
                    style={{ width: `${newSharePct}%` }}
                  />
                  <div
                    className="h-full bg-[#161616]"
                    style={{ width: `${100 - newSharePct}%` }}
                  />
                </>
              ) : null}
            </div>
            <span className="tabular shrink-0 text-[12px] font-semibold text-[#161616]">
              {newSharePct}% new
            </span>
          </div>
        </div>
      </div>

      {/* ProvinceSmallMultiples (7 cols) + CampaignTable (5 cols) */}
      <div className="grid items-stretch gap-4 xl:grid-cols-12">
        <Card className="h-full xl:col-span-7">
          <CardHeader>
            <CardTitle>Regional revenue (South Africa)</CardTitle>
            <CardAction>
              <span>Synchronized scale</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <ProvinceSmallMultiples panels={topFiveProvinces} />
          </CardContent>
          <CardFooter>
            <span>
              {topFiveProvinces[0] && topFiveProvinces[0].cents > 0
                ? `Lead province: ${topFiveProvinces[0].province} (${formatCents(topFiveProvinces[0].cents)})`
                : "0 provincial recognised revenue in window"}
            </span>
            <span className="tabular">{model.provinces.filter((p) => p.cents > 0).length} of 9 active</span>
          </CardFooter>
        </Card>

        <Card className="h-full xl:col-span-5">
          <CardHeader>
            <CardTitle>Campaign attribution</CardTitle>
            <CardAction>
              <span>UTM & partner codes</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            {model.campaigns.length === 0 ? (
              <div className="flex flex-1 items-center justify-center py-10 text-[13px] text-[#6E6E6E]">
                0 attributed paid orders in this window
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-center space-y-3">
                {model.campaigns.slice(0, 6).map((camp) => (
                  <div key={`${camp.source}-${camp.medium}-${camp.campaign}`} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[12.5px]">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate rounded-[5px] bg-[#F4F4F1] px-2 py-0.5 font-mono text-[11.5px] font-medium text-[#161616]">
                          {camp.source} / {camp.medium}
                        </span>
                        {camp.campaign ? (
                          <span className="truncate text-[11.5px] text-[#6E6E6E]">{camp.campaign}</span>
                        ) : null}
                      </span>
                      <span className="tabular shrink-0 font-semibold text-[#161616]">
                        {formatCents(camp.revenueCents)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F4F4F1]">
                        <div
                          className="h-full rounded-full bg-[var(--chart-3)]"
                          style={{ width: `${Math.max(4, Math.round((camp.revenueCents / maxCampRev) * 100))}%` }}
                        />
                      </div>
                      <span className="tabular text-[11px] text-[#6E6E6E]">{camp.orders} ord</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
          <CardFooter>
            <span className="tabular">
              {model.campaigns.reduce((s, c) => s + c.orders, 0)} attributed orders
            </span>
            <span>First-touch session capture</span>
          </CardFooter>
        </Card>
      </div>

      {/* =================================================================== */}
      {/* BAND 4 — Acquisition & Geography                                    */}
      {/* =================================================================== */}
      <div className="grid items-stretch gap-4 xl:grid-cols-12">
        <Card className="h-full xl:col-span-6">
          <CardHeader>
            <CardTitle>Acquisition channels</CardTitle>
            <CardAction>
              <span>Landing referrer per person</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <ChannelRing channels={model.channels} totalVisitors={model.totalVisitors} />
          </CardContent>
          <CardFooter>
            <span>
              {model.channels[0]
                ? `Primary channel: ${model.channels[0].source} (${model.channels[0].sharePct}%)`
                : "Awaiting live referrer traffic"}
            </span>
            <span>Localhost excluded</span>
          </CardFooter>
        </Card>

        <Card className="h-full xl:col-span-6">
          <CardHeader>
            <CardTitle>Source engagement</CardTitle>
            <CardAction>
              <span>Normalized 0 to 100</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <EngagementRadar series={model.radar} />
          </CardContent>
          <CardFooter>
            <span>100 = strongest source on each axis</span>
            <span className="tabular">{model.radar.length} sources compared</span>
          </CardFooter>
        </Card>
      </div>

      <div className="grid items-stretch gap-4 xl:grid-cols-12">
        <Card className="h-full xl:col-span-7">
          <CardHeader>
            <CardTitle>Visitor geography</CardTitle>
            <CardAction>
              <span>75 / 40 / 15 / 1% of peak</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <CountryMap countries={model.countries} />
          </CardContent>
          <CardFooter>
            <span className="tabular">
              {model.countries.filter((c) => c.visitors > 0).length} active countries
            </span>
            <span>
              {model.countries[0]
                ? `Top market: ${model.countries[0].name} (${model.countries[0].visitors})`
                : "Zero countries shaded grey"}
            </span>
          </CardFooter>
        </Card>

        <Card className="h-full xl:col-span-5">
          <CardHeader>
            <CardTitle>Top shop pages</CardTitle>
            <CardAction>
              <span>Share of shop views</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <RankedBars rows={model.pages} />
          </CardContent>
          <CardFooter>
            <span className="tabular">
              {model.pages.reduce((s, p) => s + p.views, 0)} shop pageviews
            </span>
            <span>Desk & auth paths excluded</span>
          </CardFooter>
        </Card>
      </div>

      {/* =================================================================== */}
      {/* BAND 5 — Support & Operations                                       */}
      {/* =================================================================== */}
      <div className="grid items-stretch gap-4 xl:grid-cols-12">
        <Card className="h-full xl:col-span-6">
          <CardHeader>
            <CardTitle>Support SLA & response</CardTitle>
            <CardAction>
              <span>Human staff replies only</span>
            </CardAction>
          </CardHeader>
          <CardContent className="justify-between gap-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <SolidArcGauge
                label="Avg first reply (240m)"
                value={model.support.firstReplyMinutes}
                max={240}
                display={
                  model.support.firstReplyMinutes === null
                    ? "None"
                    : `${Math.round(model.support.firstReplyMinutes)}m`
                }
              />
              <SolidArcGauge
                label="Slowest reply (240m)"
                value={model.support.slowestFirstReplyMinutes}
                max={240}
                display={
                  model.support.slowestFirstReplyMinutes === null
                    ? "None"
                    : `${Math.round(model.support.slowestFirstReplyMinutes)}m`
                }
              />
              <SolidArcGauge
                label="Avg close (48h)"
                value={model.support.closeHours}
                max={48}
                display={
                  model.support.closeHours === null
                    ? "None"
                    : `${model.support.closeHours.toFixed(1)}h`
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] bg-[#E4E4E0] ring-1 ring-[#E4E4E0] sm:grid-cols-4">
              <div className="bg-white px-3 py-2.5">
                <p className="text-[11px] text-[#5C5C5C]">Opened</p>
                <p className="tabular mt-0.5 text-[16px] font-semibold text-[#161616]">
                  {model.support.opened}
                </p>
              </div>
              <div className="bg-white px-3 py-2.5">
                <p className="text-[11px] text-[#5C5C5C]">AI solo</p>
                <p className="tabular mt-0.5 text-[16px] font-semibold text-[#161616]">
                  {model.support.autoAnswered}
                </p>
              </div>
              <div className="bg-white px-3 py-2.5">
                <p className="text-[11px] text-[#5C5C5C]">Msgs / ticket</p>
                <p className="tabular mt-0.5 text-[16px] font-semibold text-[#161616]">
                  {model.support.messagesPerTicket === null
                    ? "0"
                    : model.support.messagesPerTicket.toFixed(1)}
                </p>
              </div>
              <div className="bg-white px-3 py-2.5">
                <p className="text-[11px] text-[#5C5C5C]">Oldest open</p>
                <p className="tabular mt-0.5 truncate text-[16px] font-semibold text-[#161616]">
                  {model.support.oldest ? `${Math.round(model.support.oldest.hours)}h` : "None"}
                </p>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <span className="tabular">{model.support.measuredTickets} measured human replies</span>
            <span>
              {model.support.oldest ? (
                <Link href={`/admin/support/${model.support.oldest.id}`} className="underline">
                  Oldest: {model.support.oldest.subject.slice(0, 28)}
                </Link>
              ) : (
                "Queue clear"
              )}
            </span>
          </CardFooter>
        </Card>

        <Card className="h-full xl:col-span-6">
          <CardHeader>
            <CardTitle>Ticket volume (26 weeks)</CardTitle>
            <CardAction>
              <span>Independent 182D window</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <TicketCalendarHeatmap days={model.support.calendar26Weeks} />
          </CardContent>
          <CardFooter>
            <div className="flex flex-wrap items-center gap-1.5">
              <span>Busiest SAST hours:</span>
              {busiestHourChips.length === 0 ? (
                <span className="text-[#6E6E6E]">Quiet</span>
              ) : (
                busiestHourChips.map((chip, idx) => (
                  <span
                    key={chip.hour}
                    className={`tabular rounded-[5px] px-1.5 py-0.5 text-[11px] font-medium ${
                      idx === 0
                        ? "bg-[#C2410C] text-white"
                        : "bg-white text-[#5C5C5C] ring-1 ring-[#E4E4E0]"
                    }`}
                  >
                    {String(chip.hour).padStart(2, "0")}:00 ({chip.count})
                  </span>
                ))
              )}
            </div>
          </CardFooter>
        </Card>
      </div>

      {/* Conditional Affiliate Path Funnel */}
      {normalizedAffFunnel ? (
        <Card>
          <CardHeader>
            <CardTitle>Affiliate path</CardTitle>
            <CardAction>
              <span>Partner-attributed sessions & codes</span>
            </CardAction>
          </CardHeader>
          <CardContent>
            <FunnelChart
              steps={normalizedAffFunnel}
              layers={3}
              color="var(--chart-3)"
              onHoverStep={setHoveredAffStage}
            />
          </CardContent>
          <CardFooter>
            {hoveredAffStage ? (
              <span className="tabular font-medium text-[#161616]">
                {hoveredAffStage.label}: {hoveredAffStage.ordered} ordered ({hoveredAffStage.raw} raw) ·{" "}
                {hoveredAffStage.continuationPct}% retention
              </span>
            ) : (
              <span>Partner attribution path across active affiliate codes</span>
            )}
            <Link href="/admin/affiliates" className="font-medium text-[#161616] underline">
              Manage partners
            </Link>
          </CardFooter>
        </Card>
      ) : null}
    </div>
  );
}
