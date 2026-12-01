import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { assertStaffOrMachine, isRecognised } from "./lib/staff";

const secret = { secret: v.string() };

export const counts = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const orders = await ctx.db.query("orders").collect();
    const tickets = await ctx.db.query("tickets").collect();
    const reviews = await ctx.db.query("reviews").collect();
    return {
      toPack: orders.filter((order) => order.status === "paid").length,
      toShip: orders.filter((order) => order.status === "packing").length,
      openTickets: tickets.filter((ticket) => ticket.status === "open").length,
      pendingReviews: reviews.filter((review) => review.status === "pending").length,
    };
  },
});

export const listCustomers = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const customers = await ctx.db.query("customers").collect();
    const orders = await ctx.db.query("orders").collect();
    return customers.map((customer) => {
      const paid = orders.filter((order) => order.customerId === customer._id && isRecognised(order.status));
      const spend = paid.reduce((sum, order) => sum + order.totalCents, 0);
      const last = paid.map((order) => order.paidAt ?? order.createdAt).sort((a, b) => b - a)[0];
      return { customer, paidOrders: paid.length, spendCents: spend, lastPaidAt: last ?? null };
    });
  },
});

export const getCustomer = query({
  args: { secret: v.string(), customerId: v.id("customers") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const customer = await ctx.db.get(args.customerId);
    if (!customer) return null;
    const orders = (await ctx.db.query("orders").collect()).filter((order) => order.customerId === customer._id);
    const tickets = (await ctx.db.query("tickets").collect()).filter((ticket) => ticket.customerId === customer._id);
    return { customer, orders, tickets };
  },
});

export const saveProfile = mutation({
  args: {
    userId: v.string(),
    email: v.string(),
    name: v.string(),
    phone: v.optional(v.string()),
    address: v.optional(
      v.object({ line: v.string(), city: v.string(), province: v.string(), postalCode: v.string() }),
    ),
    newsletterOptIn: v.boolean(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: now });
      return existing._id;
    }
    return await ctx.db.insert("customers", { ...args, createdAt: now, updatedAt: now });
  },
});

export const profile = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
  },
});

export const listMyTickets = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (!customer) return [];
    const tickets = await ctx.db.query("tickets").collect();
    return tickets.filter((ticket) => ticket.customerId === customer._id).sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

export const listTickets = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const tickets = await ctx.db.query("tickets").collect();
    return tickets.sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

export const getTicket = query({
  args: { secret: v.string(), ticketId: v.id("tickets") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) return null;
    const messages = await ctx.db
      .query("ticketMessages")
      .withIndex("by_ticket", (q) => q.eq("ticketId", ticket._id))
      .collect();
    return { ticket, messages };
  },
});

export const replyTicket = mutation({
  args: { secret: v.string(), ticketId: v.id("tickets"), body: v.string(), author: v.union(v.literal("staff"), v.literal("ai")) },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) throw new Error("Ticket not found");
    const now = Date.now();
    await ctx.db.insert("ticketMessages", {
      ticketId: ticket._id,
      author: args.author,
      body: args.body,
      createdAt: now,
    });
    await ctx.db.patch(ticket._id, {
      updatedAt: now,
      firstResponseAt: args.author === "staff" ? ticket.firstResponseAt ?? now : ticket.firstResponseAt,
      autoAnswered: args.author === "ai" ? !ticket.firstResponseAt : false,
    });
  },
});

export const setTicketStatus = mutation({
  args: { secret: v.string(), ticketId: v.id("tickets"), status: v.union(v.literal("open"), v.literal("waiting"), v.literal("closed")) },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) throw new Error("Ticket not found");
    const now = Date.now();
    await ctx.db.patch(ticket._id, {
      status: args.status,
      updatedAt: now,
      closedAt: args.status === "closed" ? now : undefined,
    });
  },
});

export const openTicket = mutation({
  args: { userId: v.optional(v.string()), email: v.string(), subject: v.string(), body: v.string(), orderId: v.optional(v.id("orders")) },
  handler: async (ctx, args) => {
    const now = Date.now();
    let customerId;
    if (args.userId) {
      const customer = await ctx.db.query("customers").withIndex("by_user", (q) => q.eq("userId", args.userId!)).unique();
      customerId = customer?._id;
    }
    const ticketId = await ctx.db.insert("tickets", {
      customerId,
      orderId: args.orderId,
      email: args.email,
      subject: args.subject,
      status: "open",
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("ticketMessages", { ticketId, author: "customer", body: args.body, createdAt: now });
    return ticketId;
  },
});

export const listReviews = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    return await ctx.db.query("reviews").collect();
  },
});

export const setReviewStatus = mutation({
  args: { secret: v.string(), reviewId: v.id("reviews"), status: v.union(v.literal("published"), v.literal("rejected"), v.literal("pending")) },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    await ctx.db.patch(args.reviewId, { status: args.status, updatedAt: Date.now() });
  },
});

export const submitReview = mutation({
  args: { userId: v.string(), productSlug: v.string(), orderId: v.id("orders"), rating: v.number(), title: v.string(), body: v.string() },
  handler: async (ctx, args) => {
    if (args.body.trim().length < 24) throw new Error("Write at least 24 characters");
    const customer = await ctx.db.query("customers").withIndex("by_user", (q) => q.eq("userId", args.userId)).unique();
    const now = Date.now();
    return await ctx.db.insert("reviews", {
      productSlug: args.productSlug,
      customerId: customer?._id,
      orderId: args.orderId,
      rating: args.rating,
      title: args.title,
      body: args.body.trim(),
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const publishedReviews = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const rows = await ctx.db.query("reviews").withIndex("by_product", (q) => q.eq("productSlug", args.slug)).collect();
    return rows.filter((row) => row.status === "published");
  },
});

export const listBanners = query({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const rows = await ctx.db.query("banners").collect();
    return rows
      .map((banner) => ({ ...banner, live: banner.enabled && banner.startsAt <= now && banner.endsAt >= now }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },
});

export const saveBanner = mutation({
  args: {
    secret: v.string(),
    id: v.optional(v.id("banners")),
    label: v.string(),
    headline: v.string(),
    body: v.string(),
    linkText: v.string(),
    href: v.string(),
    theme: v.union(v.literal("dark"), v.literal("light"), v.literal("accent")),
    startsAt: v.number(),
    endsAt: v.number(),
    enabled: v.boolean(),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const { secret: _secret, id, ...rest } = args;
    if (id) {
      await ctx.db.patch(id, rest);
      return id;
    }
    return await ctx.db.insert("banners", { ...rest, sortOrder: Date.now() });
  },
});

export const deleteBanner = mutation({
  args: { secret: v.string(), id: v.id("banners") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    await ctx.db.delete(args.id);
  },
});

export const listBroadcasts = query({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const rows = await ctx.db.query("broadcasts").collect();
    return rows.filter((row) => row.endsAt >= now).sort((a, b) => b.startsAt - a.startsAt);
  },
});

export const saveBroadcast = mutation({
  args: {
    secret: v.string(),
    title: v.string(),
    body: v.string(),
    code: v.optional(v.string()),
    discountPercent: v.optional(v.number()),
    days: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const now = Date.now();
    const days = args.days ?? 10;
    return await ctx.db.insert("broadcasts", {
      title: args.title,
      body: args.body,
      code: args.code,
      discountPercent: args.discountPercent,
      startsAt: now,
      endsAt: now + days * 24 * 60 * 60 * 1000,
      createdAt: now,
    });
  },
});

export const codePercent = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const now = Date.now();
    const affiliate = await ctx.db
      .query("affiliates")
      .withIndex("by_code", (q) => q.eq("code", args.code.toUpperCase()))
      .unique();
    if (affiliate && affiliate.status === "active") {
      return { kind: "affiliate" as const, percent: affiliate.discountPercent, affiliateId: affiliate._id };
    }
    const posts = await ctx.db.query("broadcasts").collect();
    const post = posts.find((item) => item.code?.toUpperCase() === args.code.toUpperCase() && item.endsAt >= now);
    if (post?.discountPercent) return { kind: "broadcast" as const, percent: post.discountPercent };
    return null;
  },
});

export const listAffiliates = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const affiliates = await ctx.db.query("affiliates").collect();
    const banks = await ctx.db.query("affiliateBankDetails").collect();
    return affiliates.map((affiliate) => ({
      ...affiliate,
      bankDetailsOnFile: banks.some((bank) => bank.affiliateId === affiliate._id),
    }));
  },
});

export const saveAffiliate = mutation({
  args: {
    secret: v.string(),
    name: v.string(),
    email: v.string(),
    code: v.string(),
    discountPercent: v.number(),
    commissionPercent: v.number(),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    return await ctx.db.insert("affiliates", {
      name: args.name,
      email: args.email,
      code: args.code.toUpperCase(),
      discountPercent: args.discountPercent,
      commissionPercent: args.commissionPercent,
      status: "active",
      createdAt: Date.now(),
    });
  },
});

export const recordEvent = mutation({
  args: {
    name: v.string(),
    distinctId: v.string(),
    userId: v.optional(v.string()),
    path: v.optional(v.string()),
    referrer: v.optional(v.string()),
    host: v.optional(v.string()),
    slug: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const host = args.host ?? "";
    if (host.includes("localhost") || host.includes("127.0.0.1") || host.endsWith(".local")) return null;
    return await ctx.db.insert("events", { ...args, createdAt: Date.now() });
  },
});
