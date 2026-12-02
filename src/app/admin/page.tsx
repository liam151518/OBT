import { fetchQuery } from "convex/nextjs";
import { api } from "../../../convex/_generated/api";
import { DeskRefresh } from "@/components/desk/desk-refresh";
import { OverviewBoard, type OverviewModel } from "@/components/desk/overview-board";
import { formatCents } from "@/lib/format";
import { deltaPill } from "@/lib/desk-metrics";
import { trafficSnapshot } from "@/lib/posthog-insights";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

const PROVINCES = ["Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape", "Free State", "Mpumalanga", "Limpopo", "North West", "Northern Cape"];

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireStaff();
  const days = Number((await searchParams).days ?? 30);
  const windowDays = days === 7 || days === 90 ? days : 30;
  const secret = process.env.CONVEX_SERVER_SECRET ?? "";
  let sales;
  let support;
  try {
    [sales, support] = await Promise.all([
      fetchQuery(api.analytics.sales, { secret, days: windowDays }),
      fetchQuery(api.analytics.support, { secret, days: windowDays }),
    ]);
  } catch {
    return (
      <main>
        <h1 className="font-serif text-4xl tracking-tight">Overview</h1>
        <p className="mt-3 text-sm text-ink/60">Orders are not connected.</p>
      </main>
    );
  }
  const revenue = sales.byDay.map((day) => day.cents);
  const traffic = await trafficSnapshot(windowDays);
  const visitors = traffic.available ? String(traffic.visitors) : "None";
  const visitToPaid = traffic.available && traffic.visitors > 0 ? `${Math.round((sales.paidOrders / traffic.visitors) * 100)}%` : "None";
  const model: OverviewModel = {
    title: "Overview",
    days: windowDays,
    metrics: [
      ["Revenue", formatCents(sales.revenueCents), deltaPill(sales.revenueCents, sales.previousRevenueCents)],
      ["Orders paid", String(sales.paidOrders), deltaPill(sales.paidOrders, sales.previousPaidOrders)],
      ["Avg order", formatCents(sales.paidOrders ? sales.revenueCents / sales.paidOrders : 0), ""],
      ["Visitors", visitors, ""],
      ["Visit to paid", visitToPaid, ""],
    ].map(([label, value, delta]) => ({ label, value, delta, series: revenue })),
    current: revenue,
    previous: sales.hasPrevious ? sales.previousByDay.map((day) => day.cents) : [],
    parts: Object.entries(sales.statusCounts).map(([label, value]) => ({ label, value })),
    funnel: null,
    products: sales.byProduct.map((row) => ({
      slug: row.slug,
      revenue: formatCents(row.revenueCents),
      margin: `${Math.round(row.marginRate * 100)}%`,
    })),
    provinces: PROVINCES.map((province) => sales.byProvince.find((row) => row.province === province) ?? { province, cents: 0 }),
    customers: `${sales.customerCount} customers`,
    opened: String(support.opened),
    firstReply: support.firstReplyMinutes === null ? "None" : `${Math.round(support.firstReplyMinutes)}m`,
    calendar: support.calendar26Weeks,
  };
  return (
    <main>
      <DeskRefresh />
      <OverviewBoard model={model} live />
    </main>
  );
}
