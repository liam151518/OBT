import { query } from "./_generated/server";
import { v } from "convex/values";
import { assertStaffOrMachine, isRecognised } from "./lib/staff";

const DAY = 24 * 60 * 60 * 1000;

function johannesburgDay(ms: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date(ms));
}

function daysBack(days: number) {
  const keys: string[] = [];
  const now = Date.now();
  for (let index = days - 1; index >= 0; index -= 1) keys.push(johannesburgDay(now - index * DAY));
  return keys;
}

export const sales = query({
  args: { secret: v.string(), days: v.number() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const now = Date.now();
    const start = now - args.days * DAY;
    const previousStart = now - args.days * 2 * DAY;
    const orders = await ctx.db.query("orders").collect();
    const lines = await ctx.db.query("orderItems").collect();
    const recognised = orders.filter((order) => isRecognised(order.status));
    const current = recognised.filter((order) => (order.paidAt ?? order.createdAt) >= start);
    const previous = recognised.filter((order) => {
      const at = order.paidAt ?? order.createdAt;
      return at >= previousStart && at < start;
    });
    const sum = (rows: typeof current) => rows.reduce((total, order) => total + (order.goodsCents ?? order.totalCents), 0);
    const keys = daysBack(args.days);
    const prevKeys = daysBack(args.days).map((key) => {
      const date = new Date(`${key}T00:00:00+02:00`);
      return johannesburgDay(date.getTime() - args.days * DAY);
    });
    const bucket = (rows: typeof current, dayKeys: string[]) => {
      const map = Object.fromEntries(dayKeys.map((key) => [key, 0]));
      for (const order of rows) {
        const key = johannesburgDay(order.paidAt ?? order.createdAt);
        if (key in map) map[key] += order.goodsCents ?? order.totalCents;
      }
      return dayKeys.map((key) => ({ day: key, cents: map[key] ?? 0 }));
    };
    const byProductMap = new Map<string, { revenue: number; cost: number; qty: number }>();
    for (const line of lines) {
      const order = orders.find((item) => item._id === line.orderId);
      if (!order || !isRecognised(order.status) || (order.paidAt ?? order.createdAt) < start) continue;
      const row = byProductMap.get(line.productSlug) ?? { revenue: 0, cost: 0, qty: 0 };
      row.revenue += line.lineTotalCents;
      row.cost += (line.unitCost ?? 0) * line.quantity;
      row.qty += line.quantity;
      byProductMap.set(line.productSlug, row);
    }
    const provinces = ["Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape", "Free State", "Mpumalanga", "Limpopo", "North West", "Northern Cape"];
    const byProvince = provinces.map((province) => ({
      province,
      cents: current.filter((order) => order.address?.province === province).reduce((sum, order) => sum + (order.goodsCents ?? 0), 0),
    }));
    const buyers = new Set(current.map((order) => order.customerId).filter(Boolean));
    const repeat = [...buyers].filter((id) => current.filter((order) => order.customerId === id).length > 1).length;
    return {
      revenueCents: sum(current),
      previousRevenueCents: previous.length ? sum(previous) : null,
      paidOrders: current.length,
      previousPaidOrders: previous.length ? previous.length : null,
      byDay: bucket(current, keys),
      previousByDay: previous.length ? bucket(previous, prevKeys) : keys.map((day) => ({ day, cents: 0 })),
      hasPrevious: previous.length > 0,
      statusCounts: {
        pending_payment: orders.filter((order) => order.status === "pending_payment").length,
        paid: orders.filter((order) => order.status === "paid").length,
        packing: orders.filter((order) => order.status === "packing").length,
        shipped: orders.filter((order) => order.status === "shipped").length,
        delivered: orders.filter((order) => order.status === "delivered").length,
        cancelled: orders.filter((order) => order.status === "cancelled").length,
        refund_needed: orders.filter((order) => order.status === "refund_needed").length,
      },
      byProduct: [...byProductMap.entries()].map(([slug, row]) => ({
        slug,
        revenueCents: row.revenue,
        costCents: row.cost,
        marginCents: row.revenue - row.cost,
        marginRate: row.revenue ? (row.revenue - row.cost) / row.revenue : 0,
        qty: row.qty,
      })),
      byProvince,
      repeatRate: buyers.size ? repeat / buyers.size : 0,
      itemsPerOrder: current.length ? lines.filter((line) => current.some((order) => order._id === line.orderId)).reduce((sum, line) => sum + line.quantity, 0) / current.length : 0,
      customerCount: buyers.size,
      lossRate: orders.length ? orders.filter((order) => order.status === "cancelled" || order.status === "refund_needed").length / orders.length : 0,
    };
  },
});

export const support = query({
  args: { secret: v.string(), days: v.number() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const tickets = await ctx.db.query("tickets").collect();
    const start = Date.now() - args.days * DAY;
    const window = tickets.filter((ticket) => ticket.createdAt >= start);
    const replied = window.filter((ticket) => ticket.firstResponseAt);
    const replyMinutes = replied.map((ticket) => ((ticket.firstResponseAt ?? ticket.createdAt) - ticket.createdAt) / 60000);
    const closed = window.filter((ticket) => ticket.closedAt);
    const closeHours = closed.map((ticket) => ((ticket.closedAt ?? ticket.createdAt) - ticket.createdAt) / 3600000);
    const oldest = tickets
      .filter((ticket) => ticket.status !== "closed")
      .sort((a, b) => a.createdAt - b.createdAt)[0];
    const calendar: { day: string; count: number }[] = [];
    for (let index = 181; index >= 0; index -= 1) {
      const day = johannesburgDay(Date.now() - index * DAY);
      calendar.push({ day, count: tickets.filter((ticket) => johannesburgDay(ticket.createdAt) === day).length });
    }
    return {
      opened: window.length,
      firstReplyMinutes: replyMinutes.length ? replyMinutes.reduce((a, b) => a + b, 0) / replyMinutes.length : null,
      slowestFirstReplyMinutes: replyMinutes.length ? Math.max(...replyMinutes) : null,
      measuredTickets: replyMinutes.length,
      closeHours: closeHours.length ? closeHours.reduce((a, b) => a + b, 0) / closeHours.length : null,
      slowestCloseHours: closeHours.length ? Math.max(...closeHours) : null,
      closedMeasured: closeHours.length,
      autoAnswered: window.filter((ticket) => ticket.autoAnswered).length,
      oldest: oldest
        ? { id: oldest._id, subject: oldest.subject, hours: (Date.now() - oldest.createdAt) / 3600000, status: oldest.status }
        : null,
      calendar26Weeks: calendar,
    };
  },
});
