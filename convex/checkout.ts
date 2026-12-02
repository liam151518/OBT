import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { assertStaffOrMachine, isRecognised } from "./lib/staff";
import { demandForLine, stockForSize, stockMap, type StockMove } from "./lib/stock";

const address = v.object({
  line: v.string(),
  city: v.string(),
  province: v.string(),
  postalCode: v.string(),
});

export const place = mutation({
  args: {
    userId: v.optional(v.string()),
    email: v.string(),
    name: v.string(),
    phone: v.string(),
    address,
    reference: v.string(),
    paymentId: v.optional(v.string()),
    goodsCents: v.number(),
    shelfGoodsCents: v.number(),
    packSavingsCents: v.number(),
    discountCents: v.number(),
    discountKind: v.optional(v.union(v.literal("affiliate"), v.literal("broadcast"), v.literal("keep_offer"))),
    creditSpentCents: v.number(),
    earnedCreditCents: v.number(),
    deliveryMethod: v.union(v.literal("standard"), v.literal("insured"), v.literal("founder")),
    shippingCents: v.number(),
    totalCents: v.number(),
    affiliateId: v.optional(v.id("affiliates")),
    affiliateCode: v.optional(v.string()),
    campaign: v.optional(v.any()),
    lines: v.array(
      v.object({
        slug: v.string(),
        name: v.string(),
        color: v.string(),
        size: v.string(),
        qty: v.number(),
        packSize: v.number(),
        founderPack: v.optional(v.boolean()),
        founderColors: v.optional(v.array(v.string())),
        unitPrice: v.number(),
        unitCost: v.number(),
        lineTotalCents: v.number(),
        image: v.optional(v.string()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const moves = args.lines.flatMap((line) =>
      demandForLine({
        slug: line.slug,
        color: line.color,
        size: line.size,
        qty: line.qty,
        packSize: line.packSize,
        founderPack: line.founderPack,
        founderColors: line.founderColors,
      }),
    );
    const grouped = new Map<string, StockMove>();
    for (const move of moves) {
      const key = `${move.slug}::${move.color.toLowerCase()}::${move.size}`;
      const current = grouped.get(key);
      if (current) current.units += move.units;
      else grouped.set(key, { ...move });
    }
    const held: StockMove[] = [];
    for (const move of grouped.values()) {
      const product = await ctx.db
        .query("products")
        .withIndex("by_slug", (q) => q.eq("slug", move.slug))
        .unique();
      if (!product) throw new Error("That piece is no longer in the catalog");
      const variants = await ctx.db
        .query("productVariants")
        .withIndex("by_product", (q) => q.eq("productId", product._id))
        .collect();
      const variant = variants.find(
        (item) => item.colorName.toLowerCase() === move.color.toLowerCase(),
      );
      if (!variant) throw new Error("That colour is no longer available");
      const onHand = stockForSize(variant.stockBySize, move.size);
      if (onHand < move.units) {
        throw new Error(`${product.name} in ${move.color}, size ${move.size}, is sold out`);
      }
      const next = stockMap(variant.stockBySize, product.sizes);
      next[move.size] = onHand - move.units;
      await ctx.db.patch(variant._id, { stockBySize: next });
      held.push(move);
    }

    let customerId;
    if (args.userId) {
      const existing = await ctx.db
        .query("customers")
        .withIndex("by_user", (q) => q.eq("userId", args.userId!))
        .unique();
      if (existing) {
        customerId = existing._id;
        await ctx.db.patch(existing._id, {
          email: args.email,
          name: args.name,
          phone: args.phone,
          address: args.address,
          ...(args.campaign && !existing.campaign ? { campaign: args.campaign } : {}),
          updatedAt: now,
        });
      } else {
        customerId = await ctx.db.insert("customers", {
          userId: args.userId,
          email: args.email,
          name: args.name,
          phone: args.phone,
          address: args.address,
          newsletterOptIn: false,
          campaign: args.campaign,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    const orderId = await ctx.db.insert("orders", {
      userId: undefined,
      sessionId: args.userId,
      customerId,
      reference: args.reference,
      paymentId: args.paymentId,
      status: "pending_payment",
      goodsCents: args.goodsCents,
      shelfGoodsCents: args.shelfGoodsCents,
      packSavingsCents: args.packSavingsCents,
      discountCents: args.discountCents,
      discountKind: args.discountKind,
      creditSpentCents: args.creditSpentCents,
      earnedCreditCents: args.earnedCreditCents,
      deliveryMethod: args.deliveryMethod,
      shippingCents: args.shippingCents,
      totalCents: args.totalCents,
      affiliateId: args.affiliateId,
      affiliateCode: args.affiliateCode,
      campaign: args.campaign,
      stockHeld: held.length > 0,
      stockMoves: held,
      payerName: args.name,
      email: args.email,
      phone: args.phone,
      address: args.address,
      currency: "ZAR",
      createdAt: now,
      updatedAt: now,
    });

    for (const line of args.lines) {
      const matched = await ctx.db
        .query("products")
        .withIndex("by_slug", (q) => q.eq("slug", line.slug))
        .unique();
      if (!matched) continue;
      await ctx.db.insert("orderItems", {
        orderId,
        productId: matched._id,
        productName: line.name,
        productSlug: line.slug,
        colorName: line.color,
        size: line.size,
        unitPriceCents: line.unitPrice,
        unitCost: line.unitCost,
        quantity: line.qty * line.packSize,
        lineTotalCents: line.lineTotalCents,
        packSize: line.packSize,
        founderPack: line.founderPack,
        image: line.image,
      });
    }

    if (args.affiliateId && args.affiliateCode) {
      const affiliate = await ctx.db.get(args.affiliateId);
      if (affiliate && affiliate.status === "active") {
        const commissionCents = Math.floor((args.goodsCents * affiliate.commissionPercent) / 100);
        await ctx.db.insert("affiliateAttribution", {
          orderId,
          affiliateId: affiliate._id,
          code: args.affiliateCode,
          discountCents: args.discountCents,
          commissionCents,
          createdAt: now,
        });
      }
    }

    if (customerId && args.creditSpentCents > 0) {
      let remaining = args.creditSpentCents;
      const credits = await ctx.db
        .query("customerCredits")
        .withIndex("by_customer", (q) => q.eq("customerId", customerId!))
        .collect();
      credits.sort((a, b) => a.expiresAt - b.expiresAt);
      for (const credit of credits) {
        if (remaining <= 0 || credit.remainingCents <= 0 || credit.expiresAt < now) continue;
        const take = Math.min(credit.remainingCents, remaining);
        await ctx.db.patch(credit._id, {
          remainingCents: credit.remainingCents - take,
          spentOnOrderId: orderId,
        });
        remaining -= take;
      }
    }

    return orderId;
  },
});

export const markPaid = mutation({
  args: { reference: v.string(), paymentId: v.string(), totalCents: v.number() },
  handler: async (ctx, args) => {
    const order = await ctx.db
      .query("orders")
      .withIndex("by_reference", (q) => q.eq("reference", args.reference))
      .unique();
    if (!order) throw new Error("Order not found");
    if (order.totalCents !== args.totalCents) throw new Error("Amount mismatch");
    if (isRecognised(order.status)) {
      return order._id;
    }
    const now = Date.now();
    await ctx.db.patch(order._id, {
      status: "paid",
      paymentId: args.paymentId,
      paidAt: now,
      updatedAt: now,
    });

    // Grant next-order customer store credit once on unpaid -> paid flip
    if (order.customerId && (order.earnedCreditCents ?? 0) > 0) {
      const existing = await ctx.db
        .query("customerCredits")
        .withIndex("by_order", (q) => q.eq("orderId", order._id))
        .collect();
      if (existing.length === 0) {
        await ctx.db.insert("customerCredits", {
          customerId: order.customerId,
          orderId: order._id,
          amountCents: order.earnedCreditCents ?? 0,
          remainingCents: order.earnedCreditCents ?? 0,
          expiresAt: now + 90 * 24 * 60 * 60 * 1000,
          createdAt: now,
        });
      }
    }

    // Credit affiliate commission ledger once on unpaid -> paid flip
    const attribution = await ctx.db
      .query("affiliateAttribution")
      .withIndex("by_order", (q) => q.eq("orderId", order._id))
      .unique();
    if (attribution && attribution.commissionCents > 0) {
      const ledger = await ctx.db
        .query("affiliateCredit")
        .withIndex("by_affiliate", (q) => q.eq("affiliateId", attribution.affiliateId))
        .collect();
      const alreadyCredited = ledger.some((entry) => entry.orderId === order._id && entry.type === "earned");
      if (!alreadyCredited) {
        ledger.sort((a, b) => b.createdAt - a.createdAt);
        const prevBalance = ledger[0]?.balanceCents ?? 0;
        await ctx.db.insert("affiliateCredit", {
          affiliateId: attribution.affiliateId,
          orderId: order._id,
          amountCents: attribution.commissionCents,
          balanceCents: prevBalance + attribution.commissionCents,
          type: "earned",
          note: `Commission on ${order.reference ?? "order"}`,
          createdAt: now,
        });
      }
    }

    return order._id;
  },
});

export const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending: ["paid", "cancelled"],
  pending_payment: ["paid", "cancelled"],
  paid: ["packing", "cancelled", "refund_needed"],
  packing: ["shipped", "refund_needed"],
  shipped: ["delivered", "refund_needed"],
  delivered: ["refund_needed"],
  refund_needed: ["cancelled"],
  refunded: [],
  cancelled: [],
};

export const setStatus = mutation({
  args: { secret: v.string(), orderId: v.id("orders"), status: v.string() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const order = await ctx.db.get(args.orderId);
    if (!order) throw new Error("Order not found");
    const allowed = ALLOWED_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(args.status)) throw new Error("That status change is not allowed");
    const now = Date.now();
    if (args.status === "cancelled" && order.stockHeld && order.stockMoves) {
      for (const move of order.stockMoves) {
        const product = await ctx.db
          .query("products")
          .withIndex("by_slug", (q) => q.eq("slug", move.slug))
          .unique();
        if (!product) continue;
        const variants = await ctx.db
          .query("productVariants")
          .withIndex("by_product", (q) => q.eq("productId", product._id))
          .collect();
        const variant = variants.find(
          (item) => item.colorName.toLowerCase() === move.color.toLowerCase(),
        );
        if (!variant) continue;
        const next = stockMap(variant.stockBySize, product.sizes);
        next[move.size] = stockForSize(variant.stockBySize, move.size) + move.units;
        await ctx.db.patch(variant._id, { stockBySize: next });
      }
    }
    await ctx.db.patch(order._id, {
      status: args.status as typeof order.status,
      ...(args.status === "paid" && !order.paidAt ? { paidAt: now } : {}),
      ...(args.status === "cancelled" ? { stockHeld: false } : {}),
      updatedAt: now,
    });
  },
});

export const listForDesk = query({
  args: { secret: v.string() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const orders = await ctx.db.query("orders").collect();
    orders.sort((a, b) => b.createdAt - a.createdAt);
    const rows = [];
    for (const order of orders) {
      const lines = await ctx.db
        .query("orderItems")
        .withIndex("by_order", (q) => q.eq("orderId", order._id))
        .collect();
      rows.push({ order, lines });
    }
    return rows;
  },
});

export const getForDesk = query({
  args: { secret: v.string(), orderId: v.id("orders") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const order = await ctx.db.get(args.orderId);
    if (!order) return null;
    const [lines, customer, attribution] = await Promise.all([
      ctx.db
        .query("orderItems")
        .withIndex("by_order", (q) => q.eq("orderId", order._id))
        .collect(),
      order.customerId ? ctx.db.get(order.customerId) : Promise.resolve(null),
      ctx.db
        .query("affiliateAttribution")
        .withIndex("by_order", (q) => q.eq("orderId", order._id))
        .unique(),
    ]);
    return { order, lines, customer, attribution };
  },
});

export const creditForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (!customer) return 0;
    const now = Date.now();
    const credits = await ctx.db
      .query("customerCredits")
      .withIndex("by_customer", (q) => q.eq("customerId", customer._id))
      .collect();
    return credits
      .filter((credit) => credit.expiresAt >= now && credit.remainingCents > 0)
      .reduce((sum, credit) => sum + credit.remainingCents, 0);
  },
});

export const creditLedgerForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (!customer) {
      return {
        availableCents: 0,
        lifetimeEarnedCents: 0,
        expiringSoonAt: null as number | null,
        entries: [] as Array<{
          _id: string;
          amountCents: number;
          remainingCents: number;
          expiresAt: number;
          createdAt: number;
          status: "active" | "used" | "expired";
          earnedFromReference: string | null;
          spentOnReference: string | null;
        }>,
      };
    }
    const now = Date.now();
    const credits = await ctx.db
      .query("customerCredits")
      .withIndex("by_customer", (q) => q.eq("customerId", customer._id))
      .collect();
    credits.sort((a, b) => b.createdAt - a.createdAt);

    const orderIds = new Set<string>();
    for (const c of credits) {
      if (c.orderId) orderIds.add(String(c.orderId));
      if (c.spentOnOrderId) orderIds.add(String(c.spentOnOrderId));
    }
    const refMap = new Map<string, string>();
    for (const c of credits) {
      if (c.orderId && !refMap.has(String(c.orderId))) {
        const ord = await ctx.db.get(c.orderId);
        if (ord?.reference) refMap.set(String(c.orderId), ord.reference);
      }
      if (c.spentOnOrderId && !refMap.has(String(c.spentOnOrderId))) {
        const ord = await ctx.db.get(c.spentOnOrderId);
        if (ord?.reference) refMap.set(String(c.spentOnOrderId), ord.reference);
      }
    }

    const active = credits.filter((c) => c.expiresAt >= now && c.remainingCents > 0);
    const availableCents = active.reduce((sum, c) => sum + c.remainingCents, 0);
    const lifetimeEarnedCents = credits.reduce((sum, c) => sum + c.amountCents, 0);
    const expiringSoonAt =
      active.length > 0 ? Math.min(...active.map((c) => c.expiresAt)) : null;

    return {
      availableCents,
      lifetimeEarnedCents,
      expiringSoonAt,
      entries: credits.map((c) => {
        const status: "active" | "used" | "expired" =
          c.remainingCents <= 0 ? "used" : c.expiresAt < now ? "expired" : "active";
        return {
          _id: String(c._id),
          amountCents: c.amountCents,
          remainingCents: c.remainingCents,
          expiresAt: c.expiresAt,
          createdAt: c.createdAt,
          status,
          earnedFromReference: c.orderId ? (refMap.get(String(c.orderId)) ?? null) : null,
          spentOnReference: c.spentOnOrderId ? (refMap.get(String(c.spentOnOrderId)) ?? null) : null,
        };
      }),
    };
  },
});

export const lastOrderForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (!customer) return null;
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_customer", (q) => q.eq("customerId", customer._id))
      .collect();
    orders.sort((a, b) => b.createdAt - a.createdAt);
    const latest = orders[0];
    if (!latest) return null;
    return {
      name: latest.payerName ?? customer.name,
      phone: latest.phone ?? customer.phone ?? "",
      address: latest.address ?? customer.address ?? null,
    };
  },
});

export const getMine = query({
  args: { userId: v.string(), orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    const order = await ctx.db.get(args.orderId);
    if (!customer || !order || order.customerId !== customer._id) return null;
    const lines = await ctx.db
      .query("orderItems")
      .withIndex("by_order", (q) => q.eq("orderId", order._id))
      .collect();
    return { order, lines };
  },
});

export const getByReferenceForUser = query({
  args: { userId: v.optional(v.string()), reference: v.string() },
  handler: async (ctx, args) => {
    const order = await ctx.db
      .query("orders")
      .withIndex("by_reference", (q) => q.eq("reference", args.reference))
      .unique();
    if (!order) return null;
    if (args.userId && order.sessionId && order.sessionId !== args.userId) return null;
    const lines = await ctx.db
      .query("orderItems")
      .withIndex("by_order", (q) => q.eq("orderId", order._id))
      .collect();
    return {
      reference: order.reference ?? args.reference,
      status: order.status,
      totalCents: order.totalCents,
      deliveryMethod: order.deliveryMethod ?? null,
      shippingCents: order.shippingCents ?? 0,
      earnedCreditCents: order.earnedCreditCents ?? 0,
      itemCount: lines.reduce((s, l) => s + l.quantity, 0),
    };
  },
});

export const listForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (!customer) return [];
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_customer", (q) => q.eq("customerId", customer._id))
      .collect();
    orders.sort((a, b) => b.createdAt - a.createdAt);
    return Promise.all(
      orders.map(async (order) => {
        const lines = await ctx.db
          .query("orderItems")
          .withIndex("by_order", (q) => q.eq("orderId", order._id))
          .collect();
        return { ...order, lines };
      }),
    );
  },
});

export const removeSimulatedOrders = internalMutation({
  args: { createdBefore: v.number() },
  handler: async (ctx, args) => {
    const [orders, tickets, reviews, credits, reviewReqs] = await Promise.all([
      ctx.db.query("orders").collect(),
      ctx.db.query("tickets").collect(),
      ctx.db.query("reviews").collect(),
      ctx.db.query("affiliateCredit").collect(),
      ctx.db.query("reviewRequests").collect(),
    ]);
    let removed = 0;
    for (const order of orders) {
      const isSimulated =
        order.reference?.startsWith("SIM-") ||
        order.paymentId === "test" ||
        order.email === "guest@onebodytemple.co.za";
      if (!isSimulated || order.createdAt >= args.createdBefore) continue;

      const lines = await ctx.db
        .query("orderItems")
        .withIndex("by_order", (q) => q.eq("orderId", order._id))
        .collect();
      for (const line of lines) await ctx.db.delete(line._id);

      const attrs = await ctx.db
        .query("affiliateAttribution")
        .withIndex("by_order", (q) => q.eq("orderId", order._id))
        .collect();
      for (const attr of attrs) await ctx.db.delete(attr._id);

      for (const req of reviewReqs) {
        if (req.orderId === order._id) await ctx.db.delete(req._id);
      }

      for (const ticket of tickets) {
        if (ticket.orderId === order._id) await ctx.db.patch(ticket._id, { orderId: undefined });
      }
      for (const review of reviews) {
        if (review.orderId === order._id) await ctx.db.patch(review._id, { orderId: undefined });
      }
      for (const entry of credits) {
        if (entry.orderId === order._id) await ctx.db.patch(entry._id, { orderId: undefined });
      }

      await ctx.db.delete(order._id);
      removed += 1;
    }
    return { removed };
  },
});

export const recognisedCount = query({
  args: {},
  handler: async (ctx) => {
    const orders = await ctx.db.query("orders").collect();
    return orders.filter((order) => isRecognised(order.status)).length;
  },
});
