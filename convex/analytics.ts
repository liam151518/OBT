import { query } from "./_generated/server";
import { v } from "convex/values";
import { assertStaffOrMachine, isRecognised } from "./lib/staff";

const DAY = 24 * 60 * 60 * 1000;
const SHOP_TZ = "Africa/Johannesburg";

const PROVINCES = [
  "Gauteng",
  "Western Cape",
  "KwaZulu-Natal",
  "Eastern Cape",
  "Free State",
  "Mpumalanga",
  "Limpopo",
  "North West",
  "Northern Cape",
] as const;

function johannesburgDay(ms: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TZ }).format(new Date(ms));
}

function johannesburgHour(ms: number) {
  const hourStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: SHOP_TZ,
    hour: "2-digit",
    hour12: false,
  }).format(new Date(ms));
  const parsed = Number.parseInt(hourStr, 10);
  return Number.isNaN(parsed) ? 0 : parsed % 24;
}

function daysBack(days: number, now = Date.now()) {
  const keys: string[] = [];
  for (let index = days - 1; index >= 0; index -= 1) {
    keys.push(johannesburgDay(now - index * DAY));
  }
  return keys;
}

function medianOf(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) return (sorted[mid - 1] + sorted[mid]) / 2;
  return sorted[mid];
}

function orderRevenueCents(order: { goodsCents?: number; totalCents: number; shippingCents?: number }) {
  if (typeof order.goodsCents === "number") return order.goodsCents;
  return Math.max(0, order.totalCents - (order.shippingCents ?? 0));
}

export const sales = query({
  args: { secret: v.string(), days: v.number() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const now = Date.now();
    const start = now - args.days * DAY;
    const previousStart = now - args.days * 2 * DAY;

    const [orders, lines, products, customers, events, attributions] = await Promise.all([
      ctx.db.query("orders").collect(),
      ctx.db.query("orderItems").collect(),
      ctx.db.query("products").collect(),
      ctx.db.query("customers").collect(),
      ctx.db.query("events").collect(),
      ctx.db.query("affiliateAttribution").collect(),
    ]);

    const recognised = orders.filter((order) => isRecognised(order.status));
    const current = recognised.filter((order) => (order.paidAt ?? order.createdAt) >= start);
    const previous = recognised.filter((order) => {
      const at = order.paidAt ?? order.createdAt;
      return at >= previousStart && at < start;
    });

    const sumRev = (rows: typeof current) => rows.reduce((total, order) => total + orderRevenueCents(order), 0);

    const keys = daysBack(args.days, now);
    const prevKeys = keys.map((key) => {
      const date = new Date(`${key}T12:00:00+02:00`);
      return johannesburgDay(date.getTime() - args.days * DAY);
    });

    const bucket = (rows: typeof current, dayKeys: string[]) => {
      const centsMap: Record<string, number> = Object.fromEntries(dayKeys.map((key) => [key, 0]));
      const ordersMap: Record<string, number> = Object.fromEntries(dayKeys.map((key) => [key, 0]));
      for (const order of rows) {
        const key = johannesburgDay(order.paidAt ?? order.createdAt);
        if (key in centsMap) {
          centsMap[key] += orderRevenueCents(order);
          ordersMap[key] += 1;
        }
      }
      return dayKeys.map((key) => ({
        day: key,
        cents: centsMap[key] ?? 0,
        orders: ordersMap[key] ?? 0,
      }));
    };

    const byDay = bucket(current, keys);
    const previousByDay = previous.length
      ? bucket(previous, prevKeys)
      : keys.map((day) => ({ day, cents: 0, orders: 0 }));

    let peakDay: { day: string; cents: number; orders: number } | null = null;
    for (const entry of byDay) {
      if (entry.cents > 0 && (!peakDay || entry.cents > peakDay.cents)) {
        peakDay = entry;
      }
    }

    const currentIds = new Set(current.map((o) => o._id));
    const byProductMap = new Map<string, { revenue: number; cost: number; qty: number }>();
    for (const line of lines) {
      if (!currentIds.has(line.orderId)) continue;
      const row = byProductMap.get(line.productSlug) ?? { revenue: 0, cost: 0, qty: 0 };
      row.revenue += line.lineTotalCents;
      // unitCost is stored in major Rand units or cents depending on checkout snapshot;
      // checkout snapshots unitCostCents (e.g. 21000) or major (e.g. 210). Normalize safely:
      const rawUnitCost = line.unitCost ?? 0;
      const unitCostCents = rawUnitCost > 0 && rawUnitCost < 1_000 ? rawUnitCost * 100 : rawUnitCost;
      row.cost += unitCostCents * line.quantity;
      row.qty += line.quantity;
      byProductMap.set(line.productSlug, row);
    }

    const liveProducts = products
      .filter((p) => p.active || (p.status ?? "live") !== "archived")
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    const seenSlugs = new Set<string>();
    const byProduct = liveProducts.map((p) => {
      seenSlugs.add(p.slug);
      const row = byProductMap.get(p.slug) ?? { revenue: 0, cost: 0, qty: 0 };
      const marginCents = row.revenue - row.cost;
      return {
        slug: p.slug,
        name: p.name,
        image: p.representative.src,
        price: p.onSale && p.salePrice ? p.salePrice : (p.price ?? 0),
        revenueCents: row.revenue,
        costCents: row.cost,
        marginCents,
        marginRate: row.revenue > 0 ? marginCents / row.revenue : 0,
        qty: row.qty,
      };
    });
    for (const [slug, row] of byProductMap.entries()) {
      if (seenSlugs.has(slug)) continue;
      const marginCents = row.revenue - row.cost;
      byProduct.push({
        slug,
        name: slug,
        image: "",
        price: 0,
        revenueCents: row.revenue,
        costCents: row.cost,
        marginCents,
        marginRate: row.revenue > 0 ? marginCents / row.revenue : 0,
        qty: row.qty,
      });
    }

    const byProvince = PROVINCES.map((province) => {
      const provOrders = current.filter((order) => order.address?.province === province);
      const dayMap: Record<string, number> = Object.fromEntries(keys.map((key) => [key, 0]));
      for (const order of provOrders) {
        const key = johannesburgDay(order.paidAt ?? order.createdAt);
        if (key in dayMap) dayMap[key] += orderRevenueCents(order);
      }
      return {
        province,
        cents: provOrders.reduce((sum, order) => sum + orderRevenueCents(order), 0),
        orders: provOrders.length,
        byDay: keys.map((day) => ({ day, cents: dayMap[day] ?? 0 })),
      };
    });

    // Attribution / Campaign table on recognised orders in window
    const campaignMap = new Map<
      string,
      { source: string; medium: string; campaign: string; orders: number; revenueCents: number }
    >();
    for (const order of current) {
      const raw = (order.campaign ?? {}) as {
        source?: string;
        medium?: string;
        campaign?: string;
      };
      const source = raw.source?.trim() || (order.affiliateCode ? "affiliate" : "direct");
      const medium = raw.medium?.trim() || (order.affiliateCode ? order.affiliateCode : "none");
      const camp = raw.campaign?.trim() || "";
      const key = `${source}|${medium}|${camp}`;
      const entry = campaignMap.get(key) ?? {
        source,
        medium,
        campaign: camp,
        orders: 0,
        revenueCents: 0,
      };
      entry.orders += 1;
      entry.revenueCents += orderRevenueCents(order);
      campaignMap.set(key, entry);
    }
    const byCampaign = [...campaignMap.values()].sort((a, b) => b.revenueCents - a.revenueCents);

    // Earliest recognised order timestamp per customer (all-time) for New vs Returning split
    const firstOrderAtByBuyer = new Map<string, number>();
    const totalOrdersByBuyer = new Map<string, number>();
    for (const order of recognised) {
      const buyerKey = String(order.customerId ?? order.email ?? order._id);
      const at = order.paidAt ?? order.createdAt;
      const prevMin = firstOrderAtByBuyer.get(buyerKey);
      if (prevMin === undefined || at < prevMin) firstOrderAtByBuyer.set(buyerKey, at);
      totalOrdersByBuyer.set(buyerKey, (totalOrdersByBuyer.get(buyerKey) ?? 0) + 1);
    }

    let newCustomerCents = 0;
    let returningCustomerCents = 0;
    const currentBuyers = new Set<string>();
    for (const order of current) {
      const buyerKey = String(order.customerId ?? order.email ?? order._id);
      currentBuyers.add(buyerKey);
      const firstAt = firstOrderAtByBuyer.get(buyerKey) ?? (order.paidAt ?? order.createdAt);
      if (firstAt < start) {
        returningCustomerCents += orderRevenueCents(order);
      } else {
        newCustomerCents += orderRevenueCents(order);
      }
    }

    const repeatBuyersCount = [...currentBuyers].filter((key) => (totalOrdersByBuyer.get(key) ?? 0) >= 2).length;
    const totalUnits = lines
      .filter((line) => currentIds.has(line.orderId))
      .reduce((sum, line) => sum + line.quantity, 0);

    const paymentDelaysHours = current
      .filter((order) => typeof order.paidAt === "number" && order.paidAt >= order.createdAt)
      .map((order) => ((order.paidAt as number) - order.createdAt) / 3_600_000);

    const windowAllOrders = orders.filter((order) => order.createdAt >= start);
    const lostInWindow = windowAllOrders.filter(
      (order) => order.status === "cancelled" || order.status === "refund_needed",
    ).length;

    const statusCounts = {
      pending_payment: windowAllOrders.filter((o) => o.status === "pending_payment" || o.status === "pending").length,
      paid: windowAllOrders.filter((o) => o.status === "paid").length,
      packing: windowAllOrders.filter((o) => o.status === "packing").length,
      shipped: windowAllOrders.filter((o) => o.status === "shipped").length,
      delivered: windowAllOrders.filter((o) => o.status === "delivered").length,
      cancelled: windowAllOrders.filter((o) => o.status === "cancelled").length,
      refund_needed: windowAllOrders.filter((o) => o.status === "refund_needed" || o.status === "refunded").length,
    };

    // Conditional affiliate path funnel when affiliate events or attributed orders exist in window
    const affEvents = events.filter((e) => e.createdAt >= start && e.affiliateCode);
    const affOrderIds = new Set(
      attributions.filter((a) => a.createdAt >= start).map((a) => a.orderId),
    );
    const affOrdersInWindow = windowAllOrders.filter(
      (o) => o.affiliateCode || affOrderIds.has(o._id),
    );

    let affiliateFunnel: { key: string; label: string; ordered: number; raw: number }[] | null = null;
    if (affEvents.length > 0 || affOrdersInWindow.length > 0) {
      const stageSets = {
        visit: new Set<string>(),
        product: new Set<string>(),
        cart: new Set<string>(),
        checkout: new Set<string>(),
        ordered: new Set<string>(),
        paid: new Set<string>(),
      };
      for (const ev of affEvents) {
        const id = ev.userId || ev.distinctId;
        stageSets.visit.add(id);
        if (ev.name === "product_viewed") stageSets.product.add(id);
        if (ev.name === "add_to_cart") stageSets.cart.add(id);
        if (ev.name === "checkout_started") stageSets.checkout.add(id);
      }
      for (const o of affOrdersInWindow) {
        const id = String(o.sessionId ?? o.customerId ?? o.email ?? o._id);
        stageSets.visit.add(id);
        stageSets.product.add(id);
        stageSets.cart.add(id);
        stageSets.checkout.add(id);
        stageSets.ordered.add(id);
        if (isRecognised(o.status)) stageSets.paid.add(id);
      }
      const defs = [
        { key: "visit", label: "Partner visit", set: stageSets.visit },
        { key: "product", label: "Product", set: stageSets.product },
        { key: "cart", label: "Cart add", set: stageSets.cart },
        { key: "checkout", label: "Checkout", set: stageSets.checkout },
        { key: "ordered", label: "Ordered", set: stageSets.ordered },
        { key: "paid", label: "Paid", set: stageSets.paid },
      ];
      let running = new Set(defs[0].set);
      affiliateFunnel = defs.map((d, idx) => {
        if (idx > 0) running = new Set([...running].filter((x) => d.set.has(x)));
        return { key: d.key, label: d.label, raw: d.set.size, ordered: running.size };
      });
    }

    const revenueCents = sumRev(current);
    const previousRevenueCents = previous.length ? sumRev(previous) : null;
    const aovCents = current.length ? Math.round(revenueCents / current.length) : 0;
    const previousAovCents =
      previous.length && previousRevenueCents !== null ? Math.round(previousRevenueCents / previous.length) : null;

    return {
      revenueCents,
      previousRevenueCents,
      paidOrders: current.length,
      previousPaidOrders: previous.length ? previous.length : null,
      aovCents,
      previousAovCents,
      byDay,
      previousByDay,
      hasPrevious: previous.length > 0,
      peakDay,
      statusCounts,
      byProduct,
      byProvince,
      byCampaign,
      repeatRate: currentBuyers.size ? repeatBuyersCount / currentBuyers.size : 0,
      itemsPerOrder: current.length ? totalUnits / current.length : 0,
      medianPaymentHours: medianOf(paymentDelaysHours),
      customerCount: customers.length,
      windowBuyerCount: currentBuyers.size,
      lossRate: windowAllOrders.length ? lostInWindow / windowAllOrders.length : 0,
      newCustomerCents,
      returningCustomerCents,
      affiliateFunnel,
    };
  },
});

export const support = query({
  args: { secret: v.string(), days: v.number() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const now = Date.now();
    const start = now - args.days * DAY;
    const [tickets, messages] = await Promise.all([
      ctx.db.query("tickets").collect(),
      ctx.db.query("ticketMessages").collect(),
    ]);

    const windowTickets = tickets.filter((ticket) => ticket.createdAt >= start);
    const windowIds = new Set(windowTickets.map((t) => t._id));
    const windowMessages = messages.filter((m) => windowIds.has(m.ticketId));

    const replied = windowTickets.filter((ticket) => typeof ticket.firstResponseAt === "number");
    const replyMinutes = replied.map(
      (ticket) => Math.max(0, ((ticket.firstResponseAt as number) - ticket.createdAt) / 60_000),
    );
    const closed = windowTickets.filter((ticket) => typeof ticket.closedAt === "number");
    const closeHours = closed.map(
      (ticket) => Math.max(0, ((ticket.closedAt as number) - ticket.createdAt) / 3_600_000),
    );

    const oldest = tickets
      .filter((ticket) => ticket.status !== "closed")
      .sort((a, b) => a.createdAt - b.createdAt)[0];

    // Busiest hours 0..23 in Africa/Johannesburg across window tickets
    const busiestHours = Array.from({ length: 24 }, () => 0);
    for (const ticket of windowTickets) {
      busiestHours[johannesburgHour(ticket.createdAt)] += 1;
    }

    // Always 26 Sunday-aligned weeks (182 days ending at end of current week or today aligned)
    const todayIso = johannesburgDay(now);
    const todayDate = new Date(`${todayIso}T12:00:00+02:00`);
    const dow = todayDate.getUTCDay(); // Sun=0..Sat=6 at 10:00 UTC (+02:00 noon = 10:00 UTC, same calendar date)
    const endSaturdayMs = todayDate.getTime() + (6 - dow) * DAY;
    const startSundayMs = endSaturdayMs - 181 * DAY;

    const countsByDay = new Map<string, number>();
    for (const ticket of tickets) {
      const d = johannesburgDay(ticket.createdAt);
      countsByDay.set(d, (countsByDay.get(d) ?? 0) + 1);
    }

    const calendar26Weeks: { day: string; count: number; future?: boolean }[] = [];
    for (let i = 0; i < 182; i += 1) {
      const cellMs = startSundayMs + i * DAY;
      const dayKey = johannesburgDay(cellMs);
      const isFuture = dayKey > todayIso;
      calendar26Weeks.push({
        day: dayKey,
        count: isFuture ? 0 : (countsByDay.get(dayKey) ?? 0),
        future: isFuture,
      });
    }

    return {
      opened: windowTickets.length,
      firstReplyMinutes: replyMinutes.length
        ? replyMinutes.reduce((a, b) => a + b, 0) / replyMinutes.length
        : null,
      slowestFirstReplyMinutes: replyMinutes.length ? Math.max(...replyMinutes) : null,
      measuredTickets: replyMinutes.length,
      closeHours: closeHours.length ? closeHours.reduce((a, b) => a + b, 0) / closeHours.length : null,
      slowestCloseHours: closeHours.length ? Math.max(...closeHours) : null,
      closedMeasured: closeHours.length,
      autoAnswered: windowTickets.filter((ticket) => ticket.autoAnswered && !ticket.firstResponseAt).length,
      messagesPerTicket: windowTickets.length ? windowMessages.length / windowTickets.length : null,
      oldest: oldest
        ? {
            id: oldest._id,
            subject: oldest.subject,
            hours: Math.max(0, (now - oldest.createdAt) / 3_600_000),
            status: oldest.status,
          }
        : null,
      busiestHours,
      calendar26Weeks,
    };
  },
});
