import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { assertStaffOrMachine, isRecognised } from "./lib/staff";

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
    affiliateCode: v.optional(v.string()),
    lines: v.array(
      v.object({
        slug: v.string(),
        name: v.string(),
        color: v.string(),
        size: v.string(),
        qty: v.number(),
        packSize: v.number(),
        founderPack: v.optional(v.boolean()),
        unitPrice: v.number(),
        unitCost: v.number(),
        lineTotalCents: v.number(),
        image: v.optional(v.string()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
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
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    const product = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", args.lines[0]?.slug ?? ""))
      .unique();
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
      affiliateCode: args.affiliateCode,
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
        await ctx.db.patch(credit._id, { remainingCents: credit.remainingCents - take, spentOnOrderId: orderId });
        remaining -= take;
      }
    }
    void product;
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
    if (order.status === "paid" || order.status === "packing" || order.status === "shipped" || order.status === "delivered") {
      return order._id;
    }
    const now = Date.now();
    await ctx.db.patch(order._id, { status: "paid", paymentId: args.paymentId, paidAt: now, updatedAt: now });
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
    return order._id;
  },
});

const NEXT: Record<string, string[]> = {
  pending_payment: ["paid", "cancelled"],
  paid: ["packing", "cancelled", "refund_needed"],
  packing: ["shipped", "refund_needed"],
  shipped: ["delivered", "refund_needed"],
  delivered: ["refund_needed"],
  refund_needed: ["cancelled"],
  cancelled: [],
};

export const setStatus = mutation({
  args: { secret: v.string(), orderId: v.id("orders"), status: v.string() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const order = await ctx.db.get(args.orderId);
    if (!order) throw new Error("Order not found");
    const allowed = NEXT[order.status] ?? [];
    if (!allowed.includes(args.status)) throw new Error("That status change is not allowed");
    await ctx.db.patch(order._id, { status: args.status as typeof order.status, updatedAt: Date.now() });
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
    const lines = await ctx.db
      .query("orderItems")
      .withIndex("by_order", (q) => q.eq("orderId", order._id))
      .collect();
    return { order, lines };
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
    return credits.filter((credit) => credit.expiresAt >= now && credit.remainingCents > 0).reduce((sum, credit) => sum + credit.remainingCents, 0);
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

export const listForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (!customer) return [];
    const orders = await ctx.db.query("orders").collect();
    return orders.filter((order) => order.customerId === customer._id).sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const removeSimulatedOrders = internalMutation({
  args: { createdBefore: v.number() },
  handler: async (ctx, args) => {
    const orders = await ctx.db.query("orders").collect();
    let removed = 0;
    for (const order of orders) {
      if (!order.reference?.startsWith("SIM-") || order.createdAt >= args.createdBefore) continue;
      const lines = await ctx.db
        .query("orderItems")
        .withIndex("by_order", (q) => q.eq("orderId", order._id))
        .collect();
      for (const line of lines) await ctx.db.delete(line._id);
      const tickets = await ctx.db.query("tickets").collect();
      for (const ticket of tickets) {
        if (ticket.orderId === order._id) await ctx.db.patch(ticket._id, { orderId: undefined });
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
