import { fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import { OverviewBoard, type OverviewModel } from "@/components/desk/overview-board";
import { deltaMeta } from "@/lib/desk-metrics";
import { formatCents, formatDay } from "@/lib/format";
import { productInsights, trafficSnapshot } from "@/lib/posthog-insights";
import { staffClient } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const secret = await staffClient();
  const rawDays = Number((await searchParams).days ?? 30);
  const windowDays: 7 | 30 | 90 = rawDays === 7 || rawDays === 90 ? rawDays : 30;

  let sales;
  let support;
  try {
    [sales, support] = await Promise.all([
      fetchQuery(api.analytics.sales, { secret, days: windowDays }),
      fetchQuery(api.analytics.support, { secret, days: windowDays }),
    ]);
  } catch {
    return (
      <main className="rounded-[10px] border border-[#E4E4E0] bg-white p-6">
        <h1 className="font-serif text-3xl tracking-tight text-[#161616]">Overview</h1>
        <p className="mt-2 text-[13px] text-[#5C5C5C]">
          Convex analytics query is temporarily unavailable. Check server credentials and refresh.
        </p>
      </main>
    );
  }

  const [traffic, prodInsights] = await Promise.all([
    trafficSnapshot(windowDays),
    productInsights(windowDays),
  ]);

  const dayLabels = sales.byDay.map((d) => d.day);
  const firstDay = dayLabels[0] ? formatDay(dayLabels[0]) : "";
  const lastDay = dayLabels[dayLabels.length - 1] ? formatDay(dayLabels[dayLabels.length - 1]) : "";
  const dateRangeLabel = firstDay && lastDay ? `${firstDay} to ${lastDay}` : `${windowDays} days`;

  const visitorsMap = new Map(traffic.visitorsByDay.map((d) => [d.day, d.visitors]));
  const dailyVisitors = sales.byDay.map((d) => visitorsMap.get(d.day) ?? 0);
  const dailyConversion = sales.byDay.map((d, idx) => {
    const vis = dailyVisitors[idx] ?? 0;
    return vis > 0 ? Math.min(100, (d.orders / vis) * 100) : 0;
  });
  const dailyAov = sales.byDay.map((d) => (d.orders > 0 ? Math.round(d.cents / d.orders) : 0));

  const visitToPaidPct =
    traffic.available && traffic.visitors > 0
      ? (sales.paidOrders / traffic.visitors) * 100
      : 0;
  const previousVisitToPaidPct =
    traffic.available &&
    traffic.previousVisitors &&
    traffic.previousVisitors > 0 &&
    sales.previousPaidOrders !== null
      ? (sales.previousPaidOrders / traffic.previousVisitors) * 100
      : null;

  // Merge PostHog funnel with ground-truth Convex order/paid counts when PostHog is active
  const mergedFunnel = traffic.funnel.map((step) => {
    if (step.key === "paid" && sales.paidOrders > step.raw) {
      return { ...step, raw: sales.paidOrders };
    }
    return step;
  });

  const revDelta = deltaMeta(sales.revenueCents, sales.previousRevenueCents);

  const model: OverviewModel = {
    title: "Overview",
    dateRangeLabel,
    days: windowDays,
    analyticsAvailable: traffic.available,
    analyticsNotice: traffic.available ? undefined : traffic.notice,
    metrics: [
      {
        key: "revenue",
        label: "Revenue",
        value: formatCents(sales.revenueCents),
        currentNumeric: sales.revenueCents,
        previousNumeric: sales.previousRevenueCents,
        series: sales.byDay.map((d) => d.cents),
        dayLabels,
        formatPoint: "cents",
      },
      {
        key: "orders",
        label: "Orders paid",
        value: String(sales.paidOrders),
        currentNumeric: sales.paidOrders,
        previousNumeric: sales.previousPaidOrders,
        series: sales.byDay.map((d) => d.orders),
        dayLabels,
        formatPoint: "int",
      },
      {
        key: "aov",
        label: "Avg order",
        value: formatCents(sales.aovCents),
        currentNumeric: sales.aovCents,
        previousNumeric: sales.previousAovCents,
        series: dailyAov,
        dayLabels,
        formatPoint: "cents",
      },
      {
        key: "visitors",
        label: "Visitors",
        value: traffic.available ? String(traffic.visitors) : "0",
        currentNumeric: traffic.visitors,
        previousNumeric: traffic.previousVisitors,
        series: dailyVisitors,
        dayLabels,
        formatPoint: "int",
      },
      {
        key: "conversion",
        label: "Visit to paid",
        value:
          traffic.available && traffic.visitors > 0
            ? `${visitToPaidPct.toFixed(1)}%`
            : "0%",
        currentNumeric: visitToPaidPct,
        previousNumeric: previousVisitToPaidPct,
        series: dailyConversion,
        dayLabels,
        formatPoint: "percent",
      },
    ],
    revenueSeries: sales.byDay.map((d, idx) => ({
      day: d.day,
      cents: d.cents,
      previousCents: sales.previousByDay[idx]?.cents ?? 0,
      orders: d.orders,
    })),
    hasPreviousRevenue: sales.hasPrevious,
    revenueDeltaText: revDelta.hasPrior ? `${revDelta.text} vs prior ${windowDays}D` : "No prior period",
    paidOrdersCount: sales.paidOrders,
    peakDay: sales.peakDay,
    statusCounts: sales.statusCounts,
    dualSeries: sales.byDay.map((d, idx) => ({
      day: d.day,
      cents: d.cents,
      conversionPct: dailyConversion[idx] ?? 0,
    })),
    avgConversionPct: visitToPaidPct,
    funnel: mergedFunnel,
    products: sales.byProduct.map((prod) => {
      const insight = prodInsights.bySlug[prod.slug.toLowerCase()];
      return {
        slug: prod.slug,
        name: prod.name,
        image: prod.image,
        views: insight?.views ?? 0,
        dwellSeconds: insight?.dwellSeconds ?? 0,
        cartRatePct: insight?.cartRatePct ?? 0,
        cartAdds: insight?.cartAdds ?? 0,
        revenueCents: prod.revenueCents,
        costCents: prod.costCents,
        marginCents: prod.marginCents,
        marginPct: Math.round(prod.marginRate * 100),
        qty: prod.qty,
        topColor: insight?.topColor ?? null,
        topPhotoIndex: insight?.topPhotoIndex ?? null,
        avgScrollPct: insight?.avgScrollPct ?? null,
      };
    }),
    interactionMix: prodInsights.interactionMix,
    customerEconomics: {
      customerCount: sales.customerCount,
      repeatRatePct: Math.round(sales.repeatRate * 100),
      itemsPerOrder: sales.itemsPerOrder,
      medianPaymentHours: sales.medianPaymentHours,
      lossRatePct: Math.round(sales.lossRate * 100),
      newCustomerCents: sales.newCustomerCents,
      returningCustomerCents: sales.returningCustomerCents,
    },
    provinces: sales.byProvince,
    campaigns: sales.byCampaign,
    channels: traffic.channels,
    totalVisitors: traffic.visitors,
    radar: traffic.radar,
    countries: traffic.countries,
    pages: traffic.pages,
    support: {
      opened: support.opened,
      firstReplyMinutes: support.firstReplyMinutes,
      slowestFirstReplyMinutes: support.slowestFirstReplyMinutes,
      measuredTickets: support.measuredTickets,
      closeHours: support.closeHours,
      slowestCloseHours: support.slowestCloseHours,
      closedMeasured: support.closedMeasured,
      autoAnswered: support.autoAnswered,
      messagesPerTicket: support.messagesPerTicket,
      oldest: support.oldest
        ? {
            id: String(support.oldest.id),
            subject: support.oldest.subject,
            hours: support.oldest.hours,
            status: support.oldest.status,
          }
        : null,
      busiestHours: support.busiestHours,
      calendar26Weeks: support.calendar26Weeks,
    },
    affiliateFunnel: sales.affiliateFunnel,
  };

  const renderedAt = new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date());

  return (
    <main>
      <OverviewBoard model={model} live renderedAt={renderedAt} />
    </main>
  );
}
