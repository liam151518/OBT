import { AccountPreviewHarness } from "@/components/account/account-preview-fixture";
import { DeskShell } from "@/components/desk/desk-shell";
import { OverviewBoard, type OverviewModel } from "@/components/desk/overview-board";
import { formatCents } from "@/lib/format";

function isoDayOffset(offsetFromEnd: number, total = 30) {
  const base = Date.UTC(2026, 11, 2, 10, 0, 0); // 2 Dec 2026 SAST
  const ms = base - (total - 1 - offsetFromEnd) * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

const DAYS_30 = Array.from({ length: 30 }, (_, i) => isoDayOffset(i, 30));

const RICH_REV_CENTS = [
  110_000, 165_000, 55_000, 220_000, 140_250, 260_000, 195_000, 90_000, 310_000, 176_000,
  130_000, 245_000, 180_000, 290_000, 165_000, 220_000, 340_000, 195_000, 140_250, 275_000,
  210_000, 165_000, 385_000, 260_000, 195_000, 240_000, 310_000, 220_000, 285_000, 330_000,
];

const RICH_PREV_CENTS = RICH_REV_CENTS.map((v, i) =>
  Math.round(v * (0.68 + ((i * 7) % 19) * 0.015)),
);

const RICH_ORDERS = [
  1, 2, 1, 3, 2, 3, 2, 1, 4, 2,
  1, 3, 2, 3, 2, 2, 4, 2, 1, 3,
  2, 2, 5, 3, 2, 3, 4, 2, 3, 4,
];

const RICH_VISITORS = [
  42, 55, 38, 64, 51, 72, 68, 44, 89, 61,
  49, 77, 63, 84, 58, 70, 96, 66, 52, 81,
  69, 57, 112, 83, 64, 76, 94, 71, 88, 104,
];

const CALENDAR_182 = Array.from({ length: 182 }, (_, i) => {
  const base = Date.UTC(2026, 11, 5, 10, 0, 0);
  const ms = base - (181 - i) * 86_400_000;
  const iso = new Date(ms).toISOString().slice(0, 10);
  const future = i > 178;
  const count = future ? 0 : (i * 5 + (i % 7 === 0 ? 0 : 1)) % 6 === 0 ? ((i % 4) + 1) : i % 11 === 0 ? 3 : 0;
  return { day: iso, count, future };
});

function buildRichModel(): OverviewModel {
  const totalRev = RICH_REV_CENTS.reduce((a, b) => a + b, 0);
  const prevRev = RICH_PREV_CENTS.reduce((a, b) => a + b, 0);
  const totalOrd = RICH_ORDERS.reduce((a, b) => a + b, 0);
  const prevOrd = 56;
  const aov = Math.round(totalRev / totalOrd);
  const prevAov = Math.round(prevRev / prevOrd);
  const totalVis = RICH_VISITORS.reduce((a, b) => a + b, 0);
  const prevVis = 1_790;
  const convPct = (totalOrd / totalVis) * 100;
  const prevConvPct = (prevOrd / prevVis) * 100;

  const dailyConv = DAYS_30.map((_, i) => (RICH_ORDERS[i] / RICH_VISITORS[i]) * 100);
  const dailyAov = DAYS_30.map((_, i) => Math.round(RICH_REV_CENTS[i] / RICH_ORDERS[i]));

  return {
    title: "Overview · RICH fixture",
    dateRangeLabel: "3 Nov to 2 Dec 2026",
    days: 30,
    analyticsAvailable: true,
    metrics: [
      {
        key: "revenue",
        label: "Revenue",
        value: formatCents(totalRev),
        currentNumeric: totalRev,
        previousNumeric: prevRev,
        series: RICH_REV_CENTS,
        dayLabels: DAYS_30,
        formatPoint: "cents",
      },
      {
        key: "orders",
        label: "Orders paid",
        value: String(totalOrd),
        currentNumeric: totalOrd,
        previousNumeric: prevOrd,
        series: RICH_ORDERS,
        dayLabels: DAYS_30,
        formatPoint: "int",
      },
      {
        key: "aov",
        label: "Avg order",
        value: formatCents(aov),
        currentNumeric: aov,
        previousNumeric: prevAov,
        series: dailyAov,
        dayLabels: DAYS_30,
        formatPoint: "cents",
      },
      {
        key: "visitors",
        label: "Visitors",
        value: String(totalVis),
        currentNumeric: totalVis,
        previousNumeric: prevVis,
        series: RICH_VISITORS,
        dayLabels: DAYS_30,
        formatPoint: "int",
      },
      {
        key: "conversion",
        label: "Visit to paid",
        value: `${convPct.toFixed(1)}%`,
        currentNumeric: convPct,
        previousNumeric: prevConvPct,
        series: dailyConv,
        dayLabels: DAYS_30,
        formatPoint: "percent",
      },
    ],
    revenueSeries: DAYS_30.map((day, i) => ({
      day,
      cents: RICH_REV_CENTS[i],
      previousCents: RICH_PREV_CENTS[i],
      orders: RICH_ORDERS[i],
    })),
    hasPreviousRevenue: true,
    revenueDeltaText: "+24% vs prior 30D",
    paidOrdersCount: totalOrd,
    peakDay: { day: DAYS_30[22], cents: 385_000, orders: 5 },
    statusCounts: {
      pending_payment: 4,
      paid: 12,
      packing: 7,
      shipped: 16,
      delivered: 39,
      cancelled: 3,
      refund_needed: 1,
    },
    dualSeries: DAYS_30.map((day, i) => ({
      day,
      cents: RICH_REV_CENTS[i],
      conversionPct: dailyConv[i],
    })),
    avgConversionPct: convPct,
    funnel: [
      { key: "visited", label: "Visited", ordered: totalVis, raw: totalVis, previousOrdered: prevVis },
      { key: "product", label: "Product", ordered: 1_284, raw: 1_310, previousOrdered: 1_040 },
      { key: "cart_add", label: "Cart add", ordered: 342, raw: 356, previousOrdered: 278 },
      { key: "cart_view", label: "Cart view", ordered: 264, raw: 289, previousOrdered: 210 },
      { key: "checkout", label: "Checkout", ordered: 138, raw: 146, previousOrdered: 109 },
      { key: "ordered", label: "Ordered", ordered: 82, raw: 82, previousOrdered: 64 },
      { key: "paid", label: "Paid", ordered: totalOrd, raw: totalOrd, previousOrdered: prevOrd },
    ],
    products: [
      {
        slug: "washed-cotton",
        name: "Washed Cotton",
        image: "/products/washed-cotton-black-1.webp",
        views: 820,
        dwellSeconds: 54,
        cartRatePct: 19,
        cartAdds: 156,
        revenueCents: 2_860_000,
        costCents: 1_092_000,
        marginCents: 1_768_000,
        marginPct: 62,
        qty: 42,
        topColor: "Black",
        topPhotoIndex: 2,
        avgScrollPct: 78,
      },
      {
        slug: "solid-color-t-shirt",
        name: "Solid Color T-Shirt",
        image: "/products/solid-color-t-shirt-black-1.webp",
        views: 940,
        dwellSeconds: 48,
        cartRatePct: 16,
        cartAdds: 150,
        revenueCents: 2_695_000,
        costCents: 1_029_000,
        marginCents: 1_666_000,
        marginPct: 62,
        qty: 49,
        topColor: "Beige",
        topPhotoIndex: 1,
        avgScrollPct: 74,
      },
      {
        slug: "runner-cap",
        name: "Runner Cap",
        image: "/products/runner-cap-black-1.webp",
        views: 460,
        dwellSeconds: 33,
        cartRatePct: 11,
        cartAdds: 50,
        revenueCents: 965_500,
        costCents: 378_000,
        marginCents: 587_500,
        marginPct: 61,
        qty: 21,
        topColor: "Black",
        topPhotoIndex: 1,
        avgScrollPct: 66,
      },
    ],
    interactionMix: {
      productViews: 2_220,
      galleryMoves: 1_480,
      variantPicks: 910,
      packPicks: 430,
      cartAdds: 356,
    },
    customerEconomics: {
      customerCount: 164,
      repeatRatePct: 31,
      itemsPerOrder: 2.8,
      medianPaymentHours: 0.2,
      lossRatePct: 5,
      newCustomerCents: 4_120_000,
      returningCustomerCents: 2_400_500,
    },
    provinces: [
      {
        province: "Gauteng",
        cents: 2_780_000,
        orders: 31,
        byDay: DAYS_30.map((day, i) => ({ day, cents: Math.round(RICH_REV_CENTS[i] * 0.42) })),
      },
      {
        province: "Western Cape",
        cents: 2_110_000,
        orders: 24,
        byDay: DAYS_30.map((day, i) => ({ day, cents: Math.round(RICH_REV_CENTS[i] * 0.33) })),
      },
      {
        province: "KwaZulu-Natal",
        cents: 890_000,
        orders: 10,
        byDay: DAYS_30.map((day, i) => ({ day, cents: Math.round(RICH_REV_CENTS[i] * 0.13) })),
      },
      {
        province: "Eastern Cape",
        cents: 420_500,
        orders: 5,
        byDay: DAYS_30.map((day, i) => ({ day, cents: Math.round(RICH_REV_CENTS[i] * 0.07) })),
      },
      {
        province: "Free State",
        cents: 320_000,
        orders: 4,
        byDay: DAYS_30.map((day, i) => ({ day, cents: Math.round(RICH_REV_CENTS[i] * 0.05) })),
      },
    ],
    campaigns: [
      { source: "instagram", medium: "reel", campaign: "stewardship_drop", orders: 29, revenueCents: 2_640_000 },
      { source: "direct", medium: "none", campaign: "", orders: 24, revenueCents: 2_050_500 },
      { source: "affiliate", medium: "TEMPLE10", campaign: "athlete_club", orders: 13, revenueCents: 1_190_000 },
      { source: "google", medium: "organic", campaign: "", orders: 8, revenueCents: 640_000 },
    ],
    channels: [
      { source: "instagram.com", people: 912, sharePct: 43 },
      { source: "direct", people: 648, sharePct: 31 },
      { source: "google.com", people: 318, sharePct: 15 },
      { source: "tiktok.com", people: 164, sharePct: 8 },
      { source: "youtube.com", people: 58, sharePct: 3 },
    ],
    totalVisitors: totalVis,
    radar: [
      {
        source: "instagram.com",
        people: 912,
        axes: { pages: 92, views: 100, cart: 96, orders: 100, share: 100 },
      },
      {
        source: "direct",
        people: 648,
        axes: { pages: 100, views: 84, cart: 88, orders: 86, share: 71 },
      },
      {
        source: "google.com",
        people: 318,
        axes: { pages: 54, views: 58, cart: 49, orders: 38, share: 35 },
      },
    ],
    countries: [
      { code: "ZA", name: "South Africa", visitors: 1_740 },
      { code: "GB", name: "United Kingdom", visitors: 142 },
      { code: "US", name: "United States", visitors: 96 },
      { code: "NA", name: "Namibia", visitors: 54 },
      { code: "AU", name: "Australia", visitors: 41 },
      { code: "DE", name: "Germany", visitors: 27 },
    ],
    pages: [
      { path: "/", views: 1_840, sharePct: 36 },
      { path: "/product/washed-cotton", views: 980, sharePct: 19 },
      { path: "/product/solid-color-t-shirt", views: 940, sharePct: 18 },
      { path: "/shop", views: 790, sharePct: 15 },
      { path: "/product/runner-cap", views: 460, sharePct: 9 },
      { path: "/shop/female", views: 160, sharePct: 3 },
    ],
    support: {
      opened: 19,
      firstReplyMinutes: 26,
      slowestFirstReplyMinutes: 94,
      measuredTickets: 17,
      closeHours: 6.4,
      slowestCloseHours: 19.2,
      closedMeasured: 15,
      autoAnswered: 2,
      messagesPerTicket: 3.2,
      oldest: { id: "preview-ticket", subject: "Size exchange on Washed Cotton 3-Pack", hours: 5, status: "open" },
      busiestHours: [
        0, 0, 0, 0, 0, 1, 2, 2, 3, 4, 3, 2,
        2, 1, 2, 2, 1, 3, 5, 2, 1, 0, 0, 0,
      ],
      calendar26Weeks: CALENDAR_182,
    },
    affiliateFunnel: [
      { key: "visit", label: "Partner visit", ordered: 290, raw: 290 },
      { key: "product", label: "Product", ordered: 214, raw: 220 },
      { key: "cart", label: "Cart add", ordered: 68, raw: 71 },
      { key: "checkout", label: "Checkout", ordered: 31, raw: 34 },
      { key: "ordered", label: "Ordered", ordered: 16, raw: 16 },
      { key: "paid", label: "Paid", ordered: 13, raw: 13 },
    ],
  };
}

function buildEmptyModel(): OverviewModel {
  const zeroes = DAYS_30.map(() => 0);
  return {
    title: "Overview · EMPTY fixture",
    dateRangeLabel: "3 Nov to 2 Dec 2026",
    days: 30,
    analyticsAvailable: true,
    metrics: [
      {
        key: "revenue",
        label: "Revenue",
        value: "R0",
        currentNumeric: 0,
        previousNumeric: null,
        series: zeroes,
        dayLabels: DAYS_30,
        formatPoint: "cents",
      },
      {
        key: "orders",
        label: "Orders paid",
        value: "0",
        currentNumeric: 0,
        previousNumeric: null,
        series: zeroes,
        dayLabels: DAYS_30,
        formatPoint: "int",
      },
      {
        key: "aov",
        label: "Avg order",
        value: "R0",
        currentNumeric: 0,
        previousNumeric: null,
        series: zeroes,
        dayLabels: DAYS_30,
        formatPoint: "cents",
      },
      {
        key: "visitors",
        label: "Visitors",
        value: "0",
        currentNumeric: 0,
        previousNumeric: null,
        series: zeroes,
        dayLabels: DAYS_30,
        formatPoint: "int",
      },
      {
        key: "conversion",
        label: "Visit to paid",
        value: "0%",
        currentNumeric: 0,
        previousNumeric: null,
        series: zeroes,
        dayLabels: DAYS_30,
        formatPoint: "percent",
      },
    ],
    revenueSeries: DAYS_30.map((day) => ({ day, cents: 0, previousCents: 0, orders: 0 })),
    hasPreviousRevenue: false,
    revenueDeltaText: "No prior period",
    paidOrdersCount: 0,
    peakDay: null,
    statusCounts: {
      pending_payment: 0,
      paid: 0,
      packing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      refund_needed: 0,
    },
    dualSeries: DAYS_30.map((day) => ({ day, cents: 0, conversionPct: 0 })),
    avgConversionPct: 0,
    funnel: [
      { key: "visited", label: "Visited", ordered: 0, raw: 0, previousOrdered: null },
      { key: "product", label: "Product", ordered: 0, raw: 0, previousOrdered: null },
      { key: "cart_add", label: "Cart add", ordered: 0, raw: 0, previousOrdered: null },
      { key: "cart_view", label: "Cart view", ordered: 0, raw: 0, previousOrdered: null },
      { key: "checkout", label: "Checkout", ordered: 0, raw: 0, previousOrdered: null },
      { key: "ordered", label: "Ordered", ordered: 0, raw: 0, previousOrdered: null },
      { key: "paid", label: "Paid", ordered: 0, raw: 0, previousOrdered: null },
    ],
    products: [
      {
        slug: "washed-cotton",
        name: "Washed Cotton",
        image: "/products/washed-cotton-black-1.webp",
        views: 0,
        dwellSeconds: 0,
        cartRatePct: 0,
        cartAdds: 0,
        revenueCents: 0,
        costCents: 0,
        marginCents: 0,
        marginPct: 0,
        qty: 0,
        topColor: null,
        topPhotoIndex: null,
        avgScrollPct: null,
      },
      {
        slug: "solid-color-t-shirt",
        name: "Solid Color T-Shirt",
        image: "/products/solid-color-t-shirt-black-1.webp",
        views: 0,
        dwellSeconds: 0,
        cartRatePct: 0,
        cartAdds: 0,
        revenueCents: 0,
        costCents: 0,
        marginCents: 0,
        marginPct: 0,
        qty: 0,
        topColor: null,
        topPhotoIndex: null,
        avgScrollPct: null,
      },
      {
        slug: "runner-cap",
        name: "Runner Cap",
        image: "/products/runner-cap-black-1.webp",
        views: 0,
        dwellSeconds: 0,
        cartRatePct: 0,
        cartAdds: 0,
        revenueCents: 0,
        costCents: 0,
        marginCents: 0,
        marginPct: 0,
        qty: 0,
        topColor: null,
        topPhotoIndex: null,
        avgScrollPct: null,
      },
    ],
    interactionMix: { productViews: 0, galleryMoves: 0, variantPicks: 0, packPicks: 0, cartAdds: 0 },
    customerEconomics: {
      customerCount: 0,
      repeatRatePct: 0,
      itemsPerOrder: 0,
      medianPaymentHours: null,
      lossRatePct: 0,
      newCustomerCents: 0,
      returningCustomerCents: 0,
    },
    provinces: ["Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape", "Free State"].map((province) => ({
      province,
      cents: 0,
      orders: 0,
      byDay: DAYS_30.map((day) => ({ day, cents: 0 })),
    })),
    campaigns: [],
    channels: [],
    totalVisitors: 0,
    radar: [],
    countries: [],
    pages: [],
    support: {
      opened: 0,
      firstReplyMinutes: null,
      slowestFirstReplyMinutes: null,
      measuredTickets: 0,
      closeHours: null,
      slowestCloseHours: null,
      closedMeasured: 0,
      autoAnswered: 0,
      messagesPerTicket: null,
      oldest: null,
      busiestHours: Array.from({ length: 24 }, () => 0),
      calendar26Weeks: CALENDAR_182.map((c) => ({ ...c, count: 0 })),
    },
    affiliateFunnel: null,
  };
}

function buildOutOfOrderModel(rich: OverviewModel): OverviewModel {
  return {
    ...rich,
    title: "Overview · OUT_OF_ORDER funnel fixture",
    funnel: [
      { key: "visited", label: "Visited", ordered: 60, raw: 60, previousOrdered: 52 },
      { key: "product", label: "Product", ordered: 41, raw: 74, previousOrdered: 38 },
      { key: "cart_add", label: "Cart add", ordered: 24, raw: 24, previousOrdered: 20 },
      // Raw cart_view (49) > raw cart_add (24), and raw ordered passed higher than previous step:
      // OverviewBoard + FunnelChart strictly clamp/intersect ordered counts so it only narrows!
      { key: "cart_view", label: "Cart view", ordered: 19, raw: 49, previousOrdered: 16 },
      { key: "checkout", label: "Checkout", ordered: 14, raw: 27, previousOrdered: 12 },
      { key: "ordered", label: "Ordered", ordered: 9, raw: 15, previousOrdered: 8 },
      { key: "paid", label: "Paid", ordered: 7, raw: 11, previousOrdered: 6 },
    ],
    affiliateFunnel: null,
  };
}

export default async function DesignPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ fixture?: string; room?: string; section?: string; state?: string }>;
}) {
  const params = await searchParams;
  if (params.room === "account") {
    return (
      <AccountPreviewHarness
        sectionRaw={params.section}
        state={params.state === "empty" ? "empty" : "rich"}
      />
    );
  }
  const fixture = params.fixture ?? "all";
  const rich = buildRichModel();
  const empty = buildEmptyModel();
  const outOfOrder = buildOutOfOrderModel(rich);

  return (
    <DeskShell preview>
      <div className="space-y-12">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E4E4E0] bg-white px-4 py-3 text-[12.5px]">
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-[#C2410C]" />
            <span className="font-semibold text-[#161616]">Visual QA Harness</span>
            <span className="text-[#5C5C5C]">Deterministic fixtures · Zero live customer data</span>
          </div>
          <nav className="flex flex-wrap gap-1.5" aria-label="Fixture selector">
            {[
              { id: "all", label: "All fixtures" },
              { id: "rich", label: "1 · RICH" },
              { id: "empty", label: "2 · EMPTY" },
              { id: "out-of-order", label: "3 · OUT_OF_ORDER" },
            ].map((tab) => (
              <a
                key={tab.id}
                href={tab.id === "all" ? "/design-preview" : `/design-preview?fixture=${tab.id}`}
                className={`rounded-[6px] px-2.5 py-1 font-medium ${
                  fixture === tab.id
                    ? "bg-[#161616] text-white"
                    : "bg-[#F4F4F1] text-[#5C5C5C] hover:text-[#161616]"
                }`}
              >
                {tab.label}
              </a>
            ))}
          </nav>
        </div>

        {fixture === "all" || fixture === "rich" ? (
          <section id="fixture-rich">
            <OverviewBoard model={rich} />
          </section>
        ) : null}

        {fixture === "all" || fixture === "empty" ? (
          <section id="fixture-empty" className="border-t border-[#E4E4E0] pt-10">
            <OverviewBoard model={empty} />
          </section>
        ) : null}

        {fixture === "all" || fixture === "out-of-order" ? (
          <section id="fixture-out-of-order" className="border-t border-[#E4E4E0] pt-10">
            <OverviewBoard model={outOfOrder} />
          </section>
        ) : null}
      </div>
    </DeskShell>
  );
}
