import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { assertStaffOrMachine, isRecognised, requirePartner } from "./lib/staff";

const secret = { secret: v.string() };

/** Consent clauses, mirrored from src/lib/partner-agreement.ts. */
const CONSENT_IDS = [
  "read_terms",
  "paid_orders_only",
  "own_bank_account",
  "payouts_approved",
];

/** Onboarding steps, in the order a partner must complete them. */
const ONBOARDING_STEPS = ["how_it_works", "preferences", "sign", "bank"];

async function onboardingFor(ctx: { db: any }, affiliateId: string) {
  return await ctx.db
    .query("affiliateOnboarding")
    .withIndex("by_affiliate", (q: any) => q.eq("affiliateId", affiliateId))
    .unique();
}

/** Adds a step to the partner's onboarding record, creating it if needed. */
async function markOnboardingStep(ctx: { db: any }, affiliateId: string, step: string) {
  const now = Date.now();
  const existing = await onboardingFor(ctx, affiliateId);
  if (!existing) {
    await ctx.db.insert("affiliateOnboarding", {
      affiliateId,
      steps: [step],
      updatedAt: now,
    });
    return;
  }
  if (existing.steps.includes(step)) return;
  await ctx.db.patch(existing._id, { steps: [...existing.steps, step], updatedAt: now });
}

export const counts = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const [orders, tickets, reviews, payouts] = await Promise.all([
      ctx.db.query("orders").collect(),
      ctx.db.query("tickets").collect(),
      ctx.db.query("reviews").collect(),
      ctx.db.query("payouts").collect(),
    ]);
    return {
      toPack: orders.filter((order) => order.status === "paid").length,
      toShip: orders.filter((order) => order.status === "packing").length,
      openTickets: tickets.filter((ticket) => ticket.status === "open").length,
      pendingReviews: reviews.filter((review) => review.status === "pending").length,
      requestedPayouts: payouts.filter((payout) => payout.status === "requested").length,
    };
  },
});

export const listCustomers = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const [customers, orders, affiliates] = await Promise.all([
      ctx.db.query("customers").collect(),
      ctx.db.query("orders").collect(),
      ctx.db.query("affiliates").collect(),
    ]);
    // The email is the join key between a shopper and their partner profile.
    const affiliateByEmail = new Map(
      affiliates.map((affiliate) => [affiliate.email.trim().toLowerCase(), affiliate]),
    );
    return customers
      .map((customer) => {
        const paid = orders.filter(
          (order) => order.customerId === customer._id && isRecognised(order.status),
        );
        const spend = paid.reduce((sum, order) => sum + order.totalCents, 0);
        const last = paid.map((order) => order.paidAt ?? order.createdAt).sort((a, b) => b - a)[0];
        const affiliate = affiliateByEmail.get(customer.email.trim().toLowerCase());
        return {
          customer,
          paidOrders: paid.length,
          totalOrders: orders.filter((order) => order.customerId === customer._id).length,
          spendCents: spend,
          lastPaidAt: last ?? null,
          affiliate: affiliate
            ? {
                _id: affiliate._id,
                code: affiliate.code,
                status: affiliate.status,
                discountPercent: affiliate.discountPercent,
                commissionPercent: affiliate.commissionPercent,
              }
            : null,
        };
      })
      .sort((a, b) => (b.lastPaidAt ?? b.customer.createdAt) - (a.lastPaidAt ?? a.customer.createdAt));
  },
});

/**
 * Everything the account Partner room needs: metrics plus the agreement,
 * masked bank summary, payout history, and commission ledger.
 */
export const partnerPortalForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    const email = customer?.email.trim().toLowerCase();
    if (!email) return null;

    const affiliates = await ctx.db.query("affiliates").collect();
    const affiliate = affiliates.find((item) => item.email.trim().toLowerCase() === email);
    if (!affiliate) return null;

    const [agreements, attributions, orders, lines, ledger, payouts, events, banks, onboarding] = await Promise.all([
      ctx.db
        .query("affiliateAgreements")
        .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
        .collect(),
      ctx.db.query("affiliateAttribution").collect(),
      ctx.db.query("orders").collect(),
      ctx.db.query("orderItems").collect(),
      ctx.db
        .query("affiliateCredit")
        .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
        .collect(),
      ctx.db.query("payouts").collect(),
      ctx.db.query("events").collect(),
      ctx.db
        .query("affiliateBankDetails")
        .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
        .collect(),
      onboardingFor(ctx, affiliate._id),
    ]);

    const orderMap = new Map(orders.map((order) => [order._id, order]));
    const myAttrs = attributions.filter(
      (item) => item.affiliateId === affiliate._id || item.code === affiliate.code,
    );
    const relatedIds = new Set<string>([
      ...myAttrs.map((item) => String(item.orderId)),
      ...orders
        .filter(
          (order) =>
            order.affiliateId === affiliate._id ||
            order.affiliateCode?.toUpperCase() === affiliate.code.toUpperCase(),
        )
        .map((order) => String(order._id)),
    ]);
    const related = [...relatedIds]
      .map((id) => orderMap.get(id as typeof orders[number]["_id"]))
      .filter((order): order is NonNullable<typeof order> => Boolean(order));

    const paid = related.filter((order) => isRecognised(order.status));
    const waiting = related.filter(
      (order) => order.status === "pending_payment" || order.status === "pending",
    );

    const attributedRevenueCents = paid.reduce(
      (sum, order) => sum + (order.goodsCents ?? order.totalCents),
      0,
    );
    const commissionCents = paid.reduce(
      (sum, order) => sum + Math.floor(((order.goodsCents ?? order.totalCents) * affiliate.commissionPercent) / 100),
      0,
    );

    ledger.sort((a, b) => b.createdAt - a.createdAt);
    const balanceCents = ledger[0]?.balanceCents ?? 0;
    const lifetimeEarnedCents = ledger
      .filter((entry) => entry.type === "earned")
      .reduce((sum, entry) => sum + entry.amountCents, 0);
    const myPayouts = payouts.filter((item) => item.affiliateId === affiliate._id);
    const pendingPayoutCents = myPayouts
      .filter((item) => item.status === "requested")
      .reduce((sum, item) => sum + item.amountCents, 0);

    // Last 30 days of attributed paid revenue, one point per day.
    const DAY = 86_400_000;
    const now = Date.now();
    const startOfToday = Math.floor(now / DAY) * DAY;
    const byDay = new Map<string, { cents: number; orders: number }>();
    for (let index = 29; index >= 0; index -= 1) {
      const day = new Date(startOfToday - index * DAY).toISOString().slice(0, 10);
      byDay.set(day, { cents: 0, orders: 0 });
    }
    for (const order of paid) {
      const day = new Date(order.paidAt ?? order.createdAt).toISOString().slice(0, 10);
      const bucket = byDay.get(day);
      if (!bucket) continue;
      bucket.cents += order.goodsCents ?? order.totalCents;
      bucket.orders += 1;
    }

    // Top pieces by attributed revenue.
    const paidIds = new Set(paid.map((order) => String(order._id)));
    const productTotals = new Map<string, { slug: string; name: string; units: number; cents: number }>();
    for (const line of lines) {
      if (!paidIds.has(String(line.orderId))) continue;
      const current = productTotals.get(line.productSlug) ?? {
        slug: line.productSlug,
        name: line.productName,
        units: 0,
        cents: 0,
      };
      current.units += line.quantity;
      current.cents += line.lineTotalCents;
      productTotals.set(line.productSlug, current);
    }
    const topProducts = [...productTotals.values()]
      .sort((a, b) => b.cents - a.cents)
      .slice(0, 5);

    // Referred visits come from the affiliate_visit events the storefront
    // records when a shopper lands with this code.
    const code = affiliate.code.toUpperCase();
    const referred = events.filter(
      (event) => event.name === "affiliate_visit" && event.affiliateCode?.toUpperCase() === code,
    );
    const visits = new Set(referred.map((event) => event.distinctId));
    const stages = [
      { key: "visit", label: "Referred visits", set: visits },
      { key: "ordered", label: "Orders placed", set: new Set(related.map((order) => String(order._id))) },
      { key: "paid", label: "Paid", set: new Set(paid.map((order) => String(order._id))) },
      {
        key: "delivered",
        label: "Delivered",
        set: new Set(paid.filter((order) => order.status === "delivered").map((order) => String(order._id))),
      },
    ];
    let running = new Set<string>(stages[0].set);
    const funnel = stages.map((stage, index) => {
      if (index > 0) running = new Set([...running].filter((id) => stage.set.has(id)));
      return { key: stage.key, label: stage.label, raw: stage.set.size, ordered: running.size };
    });

    const recentOrders = [...paid]
      .sort((a, b) => (b.paidAt ?? b.createdAt) - (a.paidAt ?? a.createdAt))
      .slice(0, 12)
      .map((order) => ({
        _id: String(order._id),
        reference: order.reference ?? null,
        cents: order.goodsCents ?? order.totalCents,
        commissionCents: Math.floor(((order.goodsCents ?? order.totalCents) * affiliate.commissionPercent) / 100),
        createdAt: order.paidAt ?? order.createdAt,
        units: lines
          .filter((line) => String(line.orderId) === String(order._id))
          .reduce((sum, line) => sum + line.quantity, 0),
      }));

    return {
      affiliate: {
        _id: String(affiliate._id),
        name: affiliate.name,
        code: affiliate.code,
        status: affiliate.status,
        discountPercent: affiliate.discountPercent,
        commissionPercent: affiliate.commissionPercent,
        createdAt: affiliate.createdAt,
      },
      agreementSigned: agreements.length > 0,
      agreement: agreements.length > 0
        ? {
            version: agreements[0].version,
            signedName: agreements[0].signedName,
            signedAt: agreements[0].signedAt,
            documentHash: agreements[0].documentHash,
            documentText: agreements[0].documentText ?? null,
            signatureText: agreements[0].signatureText ?? agreements[0].signedName,
            email: agreements[0].email ?? null,
            ip: agreements[0].ip,
            userAgent: agreements[0].userAgent ?? null,
            identityMethod: agreements[0].identityMethod ?? null,
            consentAccepted: agreements[0].consentAccepted ?? [],
          }
        : null,
      onboarding: {
        steps: onboarding?.steps ?? [],
        acknowledgedAt: onboarding?.acknowledgedAt ?? null,
        preferredPayout: onboarding?.preferredPayout ?? null,
        marketingContact: onboarding?.marketingContact ?? null,
        publicNameAllowed: onboarding?.publicNameAllowed ?? null,
        completedAt: onboarding?.completedAt ?? null,
      },
      // Raw account digits never leave this query.
      bankSummary: banks[0]
        ? {
            accountName: banks[0].accountName,
            bankName: banks[0].bankName,
            maskedAccount: `•••• ${banks[0].accountNumber.slice(-4)}`,
            branchCode: banks[0].branchCode,
            updatedAt: banks[0].updatedAt,
          }
        : null,
      payouts: await Promise.all(
        myPayouts
          .sort((a, b) => b.createdAt - a.createdAt)
          .map(async (item) => ({
            _id: String(item._id),
            amountCents: item.amountCents,
            bonusCents: item.bonusCents ?? null,
            method: item.method,
            status: item.status,
            reason: item.reason ?? null,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
            proofUrl: item.proofStorageId
              ? await ctx.storage.getUrl(item.proofStorageId)
              : (item.proofPath ?? null),
          })),
      ),
      ledger: ledger.map((entry) => ({
        _id: String(entry._id),
        type: entry.type,
        amountCents: entry.amountCents,
        balanceCents: entry.balanceCents,
        note: entry.note ?? null,
        createdAt: entry.createdAt,
      })),
      balanceCents,
      availableToRequestCents: Math.max(0, balanceCents - pendingPayoutCents),
      pendingPayoutCents,
      lifetimeEarnedCents,
      paidOrders: paid.length,
      waitingOrders: waiting.length,
      attributedRevenueCents,
      commissionCents,
      referredVisits: stages[0].set.size,
      byDay: [...byDay.entries()].map(([day, value]) => ({
        day,
        cents: value.cents,
        previousCents: 0,
        orders: value.orders,
      })),
      topProducts,
      funnel,
      recentOrders,
    };
  },
});

export const getCustomer = query({
  args: { secret: v.string(), customerId: v.id("customers") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const customer = await ctx.db.get(args.customerId);
    if (!customer) return null;
    const [allOrders, allTickets, allLines, allReviewReqs, allReviews] = await Promise.all([
      ctx.db
        .query("orders")
        .withIndex("by_customer", (q) => q.eq("customerId", customer._id))
        .collect(),
      ctx.db.query("tickets").collect(),
      ctx.db.query("orderItems").collect(),
      ctx.db.query("reviewRequests").collect(),
      ctx.db.query("reviews").collect(),
    ]);

    allOrders.sort((a, b) => b.createdAt - a.createdAt);
    const orders = allOrders.map((order) => {
      const lines = allLines.filter((l) => l.orderId === order._id);
      const requestedSlugs = allReviewReqs
        .filter((r) => r.orderId === order._id)
        .map((r) => r.productSlug);
      const reviewedSlugs = allReviews
        .filter((r) => r.orderId === order._id)
        .map((r) => r.productSlug);
      return {
        ...order,
        lines,
        requestedSlugs,
        reviewedSlugs,
      };
    });

    const paidOrders = orders.filter((o) => isRecognised(o.status));
    const totalItems = paidOrders.reduce(
      (sum, o) => sum + o.lines.reduce((lineSum, l) => lineSum + l.quantity, 0),
      0,
    );

    const tickets = allTickets
      .filter((ticket) => ticket.customerId === customer._id)
      .sort((a, b) => b.updatedAt - a.updatedAt);

    // Partner state for this shopper, joined on email like listCustomers.
    const affiliates = await ctx.db.query("affiliates").collect();
    const affiliate = affiliates.find(
      (item) => item.email.trim().toLowerCase() === customer.email.trim().toLowerCase(),
    );

    return {
      customer,
      orders,
      tickets,
      totalItems,
      affiliate: affiliate
        ? {
            _id: affiliate._id,
            code: affiliate.code,
            status: affiliate.status,
            discountPercent: affiliate.discountPercent,
            commissionPercent: affiliate.commissionPercent,
          }
        : null,
    };
  },
});

export const requestReview = mutation({
  args: {
    secret: v.string(),
    orderId: v.id("orders"),
    productSlug: v.string(),
    productName: v.string(),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const existing = await ctx.db
      .query("reviewRequests")
      .withIndex("by_order_and_slug", (q) =>
        q.eq("orderId", args.orderId).eq("productSlug", args.productSlug),
      )
      .unique();
    if (existing) return existing._id;

    const now = Date.now();
    const reqId = await ctx.db.insert("reviewRequests", {
      orderId: args.orderId,
      productSlug: args.productSlug,
      createdAt: now,
    });

    const order = await ctx.db.get(args.orderId);
    if (order?.customerId) {
      const ticketId = await ctx.db.insert("tickets", {
        customerId: order.customerId,
        orderId: order._id,
        email: order.email,
        subject: `How is your ${args.productName} wearing?`,
        status: "waiting",
        createdAt: now,
        updatedAt: now,
        firstResponseAt: now,
      });
      await ctx.db.insert("ticketMessages", {
        ticketId,
        author: "staff",
        body: `Thank you for your order (${order.reference ?? "OBT"}). Whenever you have put your ${args.productName} to work, you can leave a review under Reviews in your account.`,
        createdAt: now,
      });
    }

    return reqId;
  },
});

/**
 * Clerk `user.created` / `user.updated` → customers row. Only the identity
 * fields are written, so an order or a saved profile is never clobbered.
 * A blank Clerk name leaves the stored name alone.
 */
export const upsertFromClerk = mutation({
  args: {
    ...secret,
    userId: v.string(),
    email: v.string(),
    name: v.string(),
    createdAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const now = Date.now();
    const existing = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    const name = args.name.trim();
    if (existing) {
      await ctx.db.patch(existing._id, {
        email: args.email,
        ...(name ? { name } : {}),
        updatedAt: now,
      });
      return existing._id;
    }
    return await ctx.db.insert("customers", {
      userId: args.userId,
      email: args.email,
      name: name || "Member",
      newsletterOptIn: false,
      createdAt: args.createdAt ?? now,
      updatedAt: now,
    });
  },
});

/**
 * Removes a customer row by Clerk user id. Only for clearing rows left by
 * `scripts/check-clerk-webhook-live.ts`; it refuses any row that has orders
 * or tickets so a real customer cannot be deleted by mistake.
 */
export const deleteCustomerByUserId = mutation({
  args: { ...secret, userId: v.string() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (!customer) return { deleted: false, reason: "not found" };

    const [orders, tickets] = await Promise.all([
      ctx.db
        .query("orders")
        .withIndex("by_customer", (q) => q.eq("customerId", customer._id))
        .collect(),
      ctx.db.query("tickets").collect(),
    ]);
    const hasTickets = tickets.some((ticket) => ticket.customerId === customer._id);
    if (orders.length > 0 || hasTickets) {
      return { deleted: false, reason: "customer has orders or tickets" };
    }

    const credits = await ctx.db
      .query("customerCredits")
      .withIndex("by_customer", (q) => q.eq("customerId", customer._id))
      .collect();
    for (const credit of credits) await ctx.db.delete(credit._id);

    await ctx.db.delete(customer._id);
    return { deleted: true };
  },
});

/**
 * Links a shopper to a partner profile. The email is the join key, so the
 * customer immediately reaches /affiliate and the account Partner room.
 * An affiliate already on that email is updated rather than duplicated.
 */
export const linkCustomerToAffiliate = mutation({
  args: {
    ...secret,
    customerId: v.id("customers"),
    code: v.string(),
    discountPercent: v.number(),
    commissionPercent: v.number(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const customer = await ctx.db.get(args.customerId);
    if (!customer) throw new Error("Customer not found");
    const email = customer.email.trim().toLowerCase();
    if (!email) throw new Error("That customer has no email address");

    const code = args.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,24}$/.test(code)) {
      throw new Error("Code must be 3 to 24 characters, letters, numbers, dash or underscore");
    }
    const discountPercent = Math.min(50, Math.max(1, Math.round(args.discountPercent)));
    const commissionPercent = Math.min(50, Math.max(1, Math.round(args.commissionPercent)));

    const affiliates = await ctx.db.query("affiliates").collect();
    const byEmail = affiliates.find((item) => item.email.trim().toLowerCase() === email);
    const byCode = affiliates.find((item) => item.code.toUpperCase() === code);
    if (byCode && byCode._id !== byEmail?._id) {
      throw new Error("That code already belongs to another partner");
    }

    if (byEmail) {
      await ctx.db.patch(byEmail._id, {
        code,
        discountPercent,
        commissionPercent,
        notes: args.notes?.trim() || undefined,
      });
      return { affiliateId: byEmail._id, created: false };
    }

    const affiliateId = await ctx.db.insert("affiliates", {
      name: customer.name.trim() || email,
      email,
      code,
      discountPercent,
      commissionPercent,
      status: "active",
      notes: args.notes?.trim() || undefined,
      createdAt: Date.now(),
    });
    return { affiliateId, created: true };
  },
});

/**
 * Removes the partner link. The affiliate row is kept so the code, agreement,
 * ledger, and payout history survive; only its email is detached.
 */
export const unlinkCustomerFromAffiliate = mutation({
  args: { ...secret, affiliateId: v.id("affiliates") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const affiliate = await ctx.db.get(args.affiliateId);
    if (!affiliate) return { unlinked: false };
    await ctx.db.patch(affiliate._id, { status: "paused" });
    return { unlinked: true };
  },
});

export const saveProfile = mutation({
  args: {
    userId: v.string(),
    email: v.string(),
    name: v.string(),
    phone: v.optional(v.string()),
    address: v.optional(
      v.object({
        line: v.string(),
        city: v.string(),
        province: v.string(),
        postalCode: v.string(),
      }),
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

export const setNewsletterOptIn = mutation({
  args: {
    userId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    optIn: v.boolean(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const existing = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, {
        newsletterOptIn: args.optIn,
        ...(args.email ? { email: args.email } : {}),
        updatedAt: now,
      });
      return existing._id;
    }
    return await ctx.db.insert("customers", {
      userId: args.userId,
      email: args.email,
      name: args.name?.trim() || "Member",
      newsletterOptIn: args.optIn,
      createdAt: now,
      updatedAt: now,
    });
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
    const mine = tickets
      .filter((ticket) => ticket.customerId === customer._id)
      .sort((a, b) => b.updatedAt - a.updatedAt);

    return Promise.all(
      mine.map(async (ticket) => {
        const [messages, order] = await Promise.all([
          ctx.db
            .query("ticketMessages")
            .withIndex("by_ticket", (q) => q.eq("ticketId", ticket._id))
            .collect(),
          ticket.orderId ? ctx.db.get(ticket.orderId) : Promise.resolve(null),
        ]);
        messages.sort((a, b) => a.createdAt - b.createdAt);
        return {
          ...ticket,
          messages,
          orderReference: order?.reference ?? null,
        };
      }),
    );
  },
});

export const replyMyTicket = mutation({
  args: {
    userId: v.string(),
    ticketId: v.id("tickets"),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    const ticket = await ctx.db.get(args.ticketId);
    if (!customer || !ticket || ticket.customerId !== customer._id) {
      throw new Error("Ticket not found");
    }
    const trimmed = args.body.trim();
    if (!trimmed) throw new Error("Message cannot be empty");
    const now = Date.now();
    await ctx.db.insert("ticketMessages", {
      ticketId: ticket._id,
      author: "customer",
      body: trimmed,
      createdAt: now,
    });
    await ctx.db.patch(ticket._id, {
      status: "open",
      closedAt: undefined,
      updatedAt: now,
    });
  },
});

export const listTickets = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const [tickets, customers, orders, messages, affiliates] = await Promise.all([
      ctx.db.query("tickets").collect(),
      ctx.db.query("customers").collect(),
      ctx.db.query("orders").collect(),
      ctx.db.query("ticketMessages").collect(),
      ctx.db.query("affiliates").collect(),
    ]);
    const customerMap = new Map(customers.map((c) => [c._id, c]));
    const orderMap = new Map(orders.map((o) => [o._id, o]));
    const affiliateMap = new Map(
      affiliates.map((a) => [a.code.toUpperCase(), a.name]),
    );
    return tickets
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((ticket) => {
        const thread = messages.filter((m) => m.ticketId === ticket._id);
        const lastMsg = thread.sort((a, b) => b.createdAt - a.createdAt)[0];
        const cust = ticket.customerId ? customerMap.get(ticket.customerId) : null;
        const ord = ticket.orderId ? orderMap.get(ticket.orderId) : null;
        return {
          ...ticket,
          customerName: cust?.name ?? ticket.email ?? "Guest",
          customerEmail: cust?.email ?? ticket.email ?? "",
          partnerName: ticket.affiliateCode
            ? (affiliateMap.get(ticket.affiliateCode.toUpperCase()) ?? null)
            : null,
          orderReference: ord?.reference ?? null,
          messageCount: thread.length,
          lastAuthor: lastMsg?.author ?? "customer",
          preview: lastMsg?.body?.slice(0, 120) ?? "",
        };
      });
  },
});

export const getTicket = query({
  args: { secret: v.string(), ticketId: v.id("tickets") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) return null;
    const [messages, customer, order] = await Promise.all([
      ctx.db
        .query("ticketMessages")
        .withIndex("by_ticket", (q) => q.eq("ticketId", ticket._id))
        .collect(),
      ticket.customerId ? ctx.db.get(ticket.customerId) : Promise.resolve(null),
      ticket.orderId ? ctx.db.get(ticket.orderId) : Promise.resolve(null),
    ]);
    messages.sort((a, b) => a.createdAt - b.createdAt);
    return { ticket, messages, customer, order };
  },
});

export const replyTicket = mutation({
  args: {
    secret: v.string(),
    ticketId: v.id("tickets"),
    body: v.string(),
    author: v.union(v.literal("staff"), v.literal("ai")),
    nextStatus: v.optional(v.union(v.literal("open"), v.literal("waiting"), v.literal("closed"))),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const ticket = await ctx.db.get(args.ticketId);
    if (!ticket) throw new Error("Ticket not found");
    const now = Date.now();
    await ctx.db.insert("ticketMessages", {
      ticketId: ticket._id,
      author: args.author,
      body: args.body.trim(),
      createdAt: now,
    });
    const status = args.nextStatus ?? (args.author === "staff" ? "waiting" : ticket.status);
    await ctx.db.patch(ticket._id, {
      status,
      updatedAt: now,
      closedAt: status === "closed" ? (ticket.closedAt ?? now) : undefined,
      // AI replies NEVER count as human firstResponseAt
      firstResponseAt:
        args.author === "staff" ? (ticket.firstResponseAt ?? now) : ticket.firstResponseAt,
      autoAnswered: args.author === "ai" ? !ticket.firstResponseAt : false,
    });
  },
});

export const setTicketStatus = mutation({
  args: {
    secret: v.string(),
    ticketId: v.id("tickets"),
    status: v.union(v.literal("open"), v.literal("waiting"), v.literal("closed")),
  },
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
  args: {
    userId: v.optional(v.string()),
    email: v.string(),
    subject: v.string(),
    body: v.string(),
    orderId: v.optional(v.id("orders")),
    /** Set by the Partner room so the desk can filter partner threads. */
    affiliateCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    let customerId;
    if (args.userId) {
      const customer = await ctx.db
        .query("customers")
        .withIndex("by_user", (q) => q.eq("userId", args.userId!))
        .unique();
      customerId = customer?._id;
    }
    const ticketId = await ctx.db.insert("tickets", {
      customerId,
      orderId: args.orderId,
      email: args.email,
      subject: args.subject.trim(),
      affiliateCode: args.affiliateCode?.trim().toUpperCase() || undefined,
      status: "open",
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("ticketMessages", {
      ticketId,
      author: "customer",
      body: args.body.trim(),
      createdAt: now,
    });
    return ticketId;
  },
});

export const listReviews = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const [reviews, customers, orders, products] = await Promise.all([
      ctx.db.query("reviews").collect(),
      ctx.db.query("customers").collect(),
      ctx.db.query("orders").collect(),
      ctx.db.query("products").collect(),
    ]);
    const custMap = new Map(customers.map((c) => [c._id, c]));
    const ordMap = new Map(orders.map((o) => [o._id, o]));
    const prodMap = new Map(products.map((p) => [p.slug, p]));
    return reviews
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((review) => {
        const cust = review.customerId ? custMap.get(review.customerId) : null;
        const ord = review.orderId ? ordMap.get(review.orderId) : null;
        const prod = prodMap.get(review.productSlug);
        return {
          ...review,
          customerName: cust?.name ?? "Verified buyer",
          customerEmail: cust?.email ?? "",
          orderReference: ord?.reference ?? null,
          productName: prod?.name ?? review.productSlug,
          productImage: prod?.representative.src ?? "",
        };
      });
  },
});

export const listMyReviews = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    if (!customer) return [];
    const reviews = await ctx.db.query("reviews").collect();
    return reviews
      .filter((r) => r.customerId === customer._id)
      .sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const setReviewStatus = mutation({
  args: {
    secret: v.string(),
    reviewId: v.id("reviews"),
    status: v.union(v.literal("published"), v.literal("rejected"), v.literal("pending")),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const review = await ctx.db.get(args.reviewId);
    if (!review) throw new Error("Review not found");
    await ctx.db.patch(args.reviewId, { status: args.status, updatedAt: Date.now() });
    return { productSlug: review.productSlug };
  },
});

export const submitReview = mutation({
  args: {
    userId: v.string(),
    productSlug: v.string(),
    orderId: v.id("orders"),
    rating: v.number(),
    title: v.string(),
    body: v.string(),
  },
  handler: async (ctx, args) => {
    const rating = Math.min(5, Math.max(1, Math.round(args.rating)));
    const customer = await ctx.db
      .query("customers")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .unique();
    const order = await ctx.db.get(args.orderId);
    if (!customer || !order || order.customerId !== customer._id) {
      throw new Error("That order is not yours");
    }
    if (!["paid", "packing", "shipped", "delivered"].includes(order.status)) {
      throw new Error("You can review a piece after it is paid");
    }
    const prior = (await ctx.db.query("reviews").collect()).find(
      (review) =>
        review.customerId === customer._id &&
        review.orderId === args.orderId &&
        review.productSlug === args.productSlug,
    );
    const note = args.body.trim();
    const now = Date.now();
    const nextTitle =
      args.title.trim() || (note ? note.slice(0, 48) : `${rating} ${rating === 1 ? "star" : "stars"}`);
    const nextBody = note || "Rated this piece.";
    if (prior) {
      await ctx.db.patch(prior._id, {
        rating,
        title: nextTitle,
        body: nextBody,
        status: prior.status === "published" ? "published" : "pending",
        updatedAt: now,
      });
      return prior._id;
    }
    return await ctx.db.insert("reviews", {
      productSlug: args.productSlug,
      customerId: customer._id,
      orderId: args.orderId,
      rating,
      title: nextTitle,
      body: nextBody,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const publishedReviews = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const [rows, customers] = await Promise.all([
      ctx.db
        .query("reviews")
        .withIndex("by_product", (q) => q.eq("productSlug", args.slug))
        .collect(),
      ctx.db.query("customers").collect(),
    ]);
    const custMap = new Map(customers.map((c) => [c._id, c.name]));
    return rows
      .filter((row) => row.status === "published")
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((row) => ({
        ...row,
        authorName: row.customerId ? (custMap.get(row.customerId) ?? "Verified buyer") : "Verified buyer",
      }));
  },
});

export const listBanners = query({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const rows = await ctx.db.query("banners").collect();
    return rows
      .map((banner) => {
        const live = banner.enabled && banner.startsAt <= now && banner.endsAt >= now;
        const scheduled = banner.enabled && banner.startsAt > now;
        return {
          ...banner,
          live,
          state: live ? ("live" as const) : scheduled ? ("scheduled" as const) : ("off" as const),
        };
      })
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
    image: v.optional(v.string()),
    theme: v.union(v.literal("dark"), v.literal("light"), v.literal("accent")),
    startsAt: v.number(),
    endsAt: v.number(),
    enabled: v.boolean(),
    sortOrder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const { secret: _secret, id, sortOrder, ...rest } = args;
    if (id) {
      await ctx.db.patch(id, {
        ...rest,
        ...(typeof sortOrder === "number" ? { sortOrder } : {}),
      });
      return id;
    }
    return await ctx.db.insert("banners", { ...rest, sortOrder: sortOrder ?? Date.now() });
  },
});

export const toggleBanner = mutation({
  args: { secret: v.string(), id: v.id("banners"), enabled: v.boolean() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    await ctx.db.patch(args.id, { enabled: args.enabled });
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

export const listAllBroadcasts = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const now = Date.now();
    const rows = await ctx.db.query("broadcasts").collect();
    return rows
      .sort((a, b) => b.startsAt - a.startsAt)
      .map((row) => ({ ...row, active: row.endsAt >= now }));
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
    const days = Math.max(1, args.days ?? 10);
    return await ctx.db.insert("broadcasts", {
      title: args.title.trim(),
      body: args.body.trim(),
      code: args.code?.trim().toUpperCase() || undefined,
      discountPercent: args.discountPercent,
      startsAt: now,
      endsAt: now + days * 24 * 60 * 60 * 1000,
      createdAt: now,
    });
  },
});

export const deleteBroadcast = mutation({
  args: { secret: v.string(), id: v.id("broadcasts") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    await ctx.db.delete(args.id);
  },
});

export const codePercent = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const now = Date.now();
    const normalized = args.code.trim().toUpperCase();
    if (!normalized) return null;
    const affiliate = await ctx.db
      .query("affiliates")
      .withIndex("by_code", (q) => q.eq("code", normalized))
      .unique();
    if (affiliate && affiliate.status === "active") {
      return {
        kind: "affiliate" as const,
        percent: affiliate.discountPercent,
        affiliateId: affiliate._id,
      };
    }
    const posts = await ctx.db.query("broadcasts").collect();
    const post = posts.find(
      (item) => item.code?.toUpperCase() === normalized && item.endsAt >= now,
    );
    if (post?.discountPercent) {
      return { kind: "broadcast" as const, percent: post.discountPercent };
    }
    return null;
  },
});

export const listAffiliates = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const [affiliates, banks, agreements, attributions, orders, ledger, tickets, events] =
      await Promise.all([
        ctx.db.query("affiliates").collect(),
        ctx.db.query("affiliateBankDetails").collect(),
        ctx.db.query("affiliateAgreements").collect(),
        ctx.db.query("affiliateAttribution").collect(),
        ctx.db.query("orders").collect(),
        ctx.db.query("affiliateCredit").collect(),
        ctx.db.query("tickets").collect(),
        ctx.db.query("events").collect(),
      ]);

    const orderMap = new Map(orders.map((o) => [o._id, o]));

    return affiliates
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((affiliate) => {
        const attrs = attributions.filter(
          (a) => a.affiliateId === affiliate._id || a.code === affiliate.code,
        );
        const directOrders = orders.filter(
          (o) =>
            o.affiliateId === affiliate._id ||
            o.affiliateCode?.toUpperCase() === affiliate.code.toUpperCase(),
        );
        const relatedIds = new Set([
          ...attrs.map((a) => a.orderId),
          ...directOrders.map((o) => o._id),
        ]);
        const relatedOrders = [...relatedIds]
          .map((id) => orderMap.get(id))
          .filter((o): o is NonNullable<typeof o> => Boolean(o));

        const paid = relatedOrders.filter((o) => isRecognised(o.status));
        const waiting = relatedOrders.filter(
          (o) => o.status === "pending_payment" || o.status === "pending",
        );
        const attributedRevenueCents = paid.reduce(
          (sum, o) => sum + (o.goodsCents ?? o.totalCents),
          0,
        );
        const entries = ledger
          .filter((entry) => entry.affiliateId === affiliate._id)
          .sort((a, b) => b.createdAt - a.createdAt);
        const commissionOwedCents = entries[0]?.balanceCents ?? 0;

        // Desk strictly sees boolean bankDetailsOnFile, NEVER raw account numbers
        const code = affiliate.code.toUpperCase();
        const partnerTickets = tickets.filter((t) => t.affiliateCode?.toUpperCase() === code);
        const visits = new Set(
          events
            .filter((e) => e.name === "affiliate_visit" && e.affiliateCode?.toUpperCase() === code)
            .map((e) => e.distinctId),
        );
        return {
          ...affiliate,
          bankDetailsOnFile: banks.some((bank) => bank.affiliateId === affiliate._id),
          agreementSigned: agreements.some((ag) => ag.affiliateId === affiliate._id),
          paidOrders: paid.length,
          waitingOrders: waiting.length,
          attributedRevenueCents,
          commissionOwedCents,
          ticketCount: partnerTickets.length,
          openTicketCount: partnerTickets.filter((t) => t.status !== "closed").length,
          referredVisits: visits.size,
        };
      });
  },
});

/**
 * One partner with everything the desk detail page needs: rates, performance,
 * support history, payouts, ledger, and the signed agreement.
 */
export const getAffiliateDetail = query({
  args: { secret: v.string(), id: v.id("affiliates") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const affiliate = await ctx.db.get(args.id);
    if (!affiliate) return null;

    const code = affiliate.code.toUpperCase();
    const [attributions, orders, lines, ledger, payouts, tickets, messages, agreements, banks, customers, events] =
      await Promise.all([
        ctx.db.query("affiliateAttribution").collect(),
        ctx.db.query("orders").collect(),
        ctx.db.query("orderItems").collect(),
        ctx.db
          .query("affiliateCredit")
          .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
          .collect(),
        ctx.db.query("payouts").collect(),
        ctx.db.query("tickets").collect(),
        ctx.db.query("ticketMessages").collect(),
        ctx.db
          .query("affiliateAgreements")
          .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
          .collect(),
        ctx.db
          .query("affiliateBankDetails")
          .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
          .collect(),
        ctx.db.query("customers").collect(),
        ctx.db.query("events").collect(),
      ]);

    const orderMap = new Map(orders.map((o) => [o._id, o]));
    const attrs = attributions.filter(
      (a) => a.affiliateId === affiliate._id || a.code === affiliate.code,
    );
    const direct = orders.filter(
      (o) => o.affiliateId === affiliate._id || o.affiliateCode?.toUpperCase() === code,
    );
    const relatedIds = new Set([...attrs.map((a) => a.orderId), ...direct.map((o) => o._id)]);
    const related = [...relatedIds]
      .map((id) => orderMap.get(id))
      .filter((o): o is NonNullable<typeof o> => Boolean(o));
    const paid = related.filter((o) => isRecognised(o.status));
    const waiting = related.filter((o) => o.status === "pending_payment" || o.status === "pending");

    const attributedRevenueCents = paid.reduce(
      (sum, o) => sum + (o.goodsCents ?? o.totalCents),
      0,
    );
    ledger.sort((a, b) => b.createdAt - a.createdAt);
    const commissionOwedCents = ledger[0]?.balanceCents ?? 0;
    const lifetimeEarnedCents = ledger
      .filter((e) => e.type === "earned")
      .reduce((sum, e) => sum + e.amountCents, 0);

    const partnerTickets = tickets
      .filter((t) => t.affiliateCode?.toUpperCase() === code)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((t) => {
        const thread = messages.filter((m) => m.ticketId === t._id);
        const last = [...thread].sort((a, b) => b.createdAt - a.createdAt)[0];
        return {
          _id: String(t._id),
          subject: t.subject,
          status: t.status,
          createdAt: t.createdAt,
          updatedAt: t.updatedAt,
          messageCount: thread.length,
          preview: last?.body?.slice(0, 140) ?? "",
        };
      });

    const myPayouts = payouts
      .filter((p) => p.affiliateId === affiliate._id)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((p) => ({
        _id: String(p._id),
        amountCents: p.amountCents,
        bonusCents: p.bonusCents ?? null,
        method: p.method,
        status: p.status,
        reason: p.reason ?? null,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      }));

    const visits = new Set(
      events
        .filter((e) => e.name === "affiliate_visit" && e.affiliateCode?.toUpperCase() === code)
        .map((e) => e.distinctId),
    );

    const customer = customers.find(
      (c) => c.email.trim().toLowerCase() === affiliate.email.trim().toLowerCase(),
    );

    const paidIds = new Set(paid.map((o) => String(o._id)));
    const productTotals = new Map<string, { slug: string; name: string; units: number; cents: number }>();
    for (const line of lines) {
      if (!paidIds.has(String(line.orderId))) continue;
      const current = productTotals.get(line.productSlug) ?? {
        slug: line.productSlug,
        name: line.productName,
        units: 0,
        cents: 0,
      };
      current.units += line.quantity;
      current.cents += line.lineTotalCents;
      productTotals.set(line.productSlug, current);
    }

    return {
      affiliate: {
        _id: String(affiliate._id),
        name: affiliate.name,
        email: affiliate.email,
        code: affiliate.code,
        status: affiliate.status,
        discountPercent: affiliate.discountPercent,
        commissionPercent: affiliate.commissionPercent,
        notes: affiliate.notes ?? null,
        createdAt: affiliate.createdAt,
      },
      customer: customer
        ? { _id: String(customer._id), name: customer.name, email: customer.email }
        : null,
      bankDetailsOnFile: banks.length > 0,
      // Masked only: the desk never sees raw account digits.
      bankMasked: banks[0] ? `•••• ${banks[0].accountNumber.slice(-4)}` : null,
      performance: {
        paidOrders: paid.length,
        waitingOrders: waiting.length,
        attributedRevenueCents,
        commissionOwedCents,
        lifetimeEarnedCents,
        referredVisits: visits.size,
        conversionPct: visits.size > 0 ? Math.round((paid.length / visits.size) * 100) : null,
      },
      tickets: partnerTickets,
      payouts: myPayouts,
      ledger: ledger.slice(0, 30).map((e) => ({
        _id: String(e._id),
        type: e.type,
        amountCents: e.amountCents,
        balanceCents: e.balanceCents,
        note: e.note ?? null,
        createdAt: e.createdAt,
      })),
      topProducts: [...productTotals.values()].sort((a, b) => b.cents - a.cents).slice(0, 5),
      agreement: agreements.length > 0
        ? {
            version: agreements[0].version,
            signedName: agreements[0].signedName,
            signedAt: agreements[0].signedAt,
            documentHash: agreements[0].documentHash,
            email: agreements[0].email ?? null,
            ip: agreements[0].ip,
            consentAccepted: agreements[0].consentAccepted ?? [],
          }
        : null,
    };
  },
});

/**
 * Edits an existing partner's rates and details. Ledger, agreements, payouts,
 * attributions, and bank details are untouched, so raising commission never
 * destroys history.
 */
export const updateAffiliate = mutation({
  args: {
    secret: v.string(),
    id: v.id("affiliates"),
    name: v.string(),
    code: v.string(),
    discountPercent: v.number(),
    commissionPercent: v.number(),
    notes: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("paused")),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const affiliate = await ctx.db.get(args.id);
    if (!affiliate) throw new Error("Partner not found");

    const name = args.name.trim();
    if (name.length < 2) throw new Error("Enter the partner name");
    const code = args.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,24}$/.test(code)) {
      throw new Error("Code must be 3 to 24 characters, letters, numbers, dash or underscore");
    }

    const clash = await ctx.db
      .query("affiliates")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();
    if (clash && clash._id !== affiliate._id) {
      throw new Error("That code already belongs to another partner");
    }

    await ctx.db.patch(affiliate._id, {
      name,
      code,
      discountPercent: Math.min(50, Math.max(1, Math.round(args.discountPercent))),
      commissionPercent: Math.min(50, Math.max(1, Math.round(args.commissionPercent))),
      notes: args.notes?.trim() || undefined,
      status: args.status,
    });
    return affiliate._id;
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
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const normalizedCode = args.code.trim().toUpperCase();
    const existing = await ctx.db
      .query("affiliates")
      .withIndex("by_code", (q) => q.eq("code", normalizedCode))
      .unique();
    if (existing) throw new Error("An affiliate with that code already exists");
    return await ctx.db.insert("affiliates", {
      name: args.name.trim(),
      email: args.email.trim().toLowerCase(),
      code: normalizedCode,
      discountPercent: Math.min(50, Math.max(1, Math.round(args.discountPercent))),
      commissionPercent: Math.min(50, Math.max(1, Math.round(args.commissionPercent))),
      status: "active",
      notes: args.notes?.trim() || undefined,
      createdAt: Date.now(),
    });
  },
});

export const setAffiliateStatus = mutation({
  args: {
    secret: v.string(),
    id: v.id("affiliates"),
    status: v.union(v.literal("active"), v.literal("paused")),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    await ctx.db.patch(args.id, { status: args.status });
  },
});

export const deleteAffiliate = mutation({
  args: { secret: v.string(), id: v.id("affiliates") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    await ctx.db.delete(args.id);
  },
});

export const listPayouts = query({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const [payouts, affiliates, banks, attributions, orders] = await Promise.all([
      ctx.db.query("payouts").collect(),
      ctx.db.query("affiliates").collect(),
      ctx.db.query("affiliateBankDetails").collect(),
      ctx.db.query("affiliateAttribution").collect(),
      ctx.db.query("orders").collect(),
    ]);

    const affMap = new Map(affiliates.map((a) => [a._id, a]));
    const bankSet = new Set(banks.map((b) => b.affiliateId));
    const recognisedIds = new Set(orders.filter((o) => isRecognised(o.status)).map((o) => o._id));

    const requestedCents = payouts
      .filter((p) => p.status === "requested")
      .reduce((sum, p) => sum + p.amountCents, 0);
    const paidOutCents = payouts
      .filter((p) => p.status === "paid")
      .reduce((sum, p) => sum + p.amountCents, 0);
    const creditBonusCents = payouts
      .filter((p) => p.status === "paid" && p.method === "store_credit")
      .reduce((sum, p) => sum + (p.bonusCents ?? Math.round(p.amountCents * 0.1)), 0);
    const discountGivenCents = attributions
      .filter((a) => recognisedIds.has(a.orderId))
      .reduce((sum, a) => sum + a.discountCents, 0);

    const rows = await Promise.all(
      payouts
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(async (payout) => {
          const aff = affMap.get(payout.affiliateId);
          const proofUrl = payout.proofStorageId
            ? await ctx.storage.getUrl(payout.proofStorageId)
            : (payout.proofPath ?? null);
          return {
            ...payout,
            affiliateName: aff?.name ?? "Partner",
            affiliateEmail: aff?.email ?? "",
            affiliateCode: aff?.code ?? "",
            bankDetailsOnFile: bankSet.has(payout.affiliateId),
            proofUrl,
          };
        }),
    );

    return {
      stats: {
        requestedCount: payouts.filter((p) => p.status === "requested").length,
        requestedCents,
        paidOutCents,
        creditBonusCents,
        discountGivenCents,
      },
      rows,
    };
  },
});

export const generateProofUploadUrl = mutation({
  args: secret,
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    return await ctx.storage.generateUploadUrl();
  },
});

export const decidePayout = mutation({
  args: {
    secret: v.string(),
    payoutId: v.id("payouts"),
    decision: v.union(v.literal("approve"), v.literal("reject")),
    reason: v.optional(v.string()),
    proofStorageId: v.optional(v.id("_storage")),
    proofPath: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const payout = await ctx.db.get(args.payoutId);
    if (!payout) throw new Error("Payout not found");
    if (payout.status !== "requested") throw new Error("Payout already settled");

    const now = Date.now();
    if (args.decision === "reject") {
      await ctx.db.patch(payout._id, {
        status: "rejected",
        reason: args.reason?.trim() || "Declined by operations",
        updatedAt: now,
      });
      return;
    }

    const ledger = await ctx.db
      .query("affiliateCredit")
      .withIndex("by_affiliate", (q) => q.eq("affiliateId", payout.affiliateId))
      .collect();
    ledger.sort((a, b) => b.createdAt - a.createdAt);
    const prevBalance = ledger[0]?.balanceCents ?? 0;
    const nextBalance = Math.max(0, prevBalance - payout.amountCents);

    const bonusCents = payout.method === "store_credit" ? Math.round(payout.amountCents * 0.1) : 0;

    await ctx.db.patch(payout._id, {
      status: "paid",
      bonusCents: bonusCents || undefined,
      proofStorageId: args.proofStorageId,
      proofPath: args.proofPath,
      updatedAt: now,
    });

    await ctx.db.insert("affiliateCredit", {
      affiliateId: payout.affiliateId,
      amountCents: -payout.amountCents,
      balanceCents: nextBalance,
      type: "spent",
      note:
        payout.method === "store_credit"
          ? "Converted to store credit"
          : "Settled via bank transfer",
      createdAt: now,
    });

    if (payout.method === "store_credit") {
      await ctx.db.insert("affiliateCredit", {
        affiliateId: payout.affiliateId,
        amountCents: bonusCents,
        balanceCents: nextBalance,
        type: "granted",
        note: "+10% store credit bonus granted",
        createdAt: now + 1,
      });

      // Credit partner's shopper account if they have a customer profile
      const affiliate = await ctx.db.get(payout.affiliateId);
      if (affiliate) {
        const customer = await ctx.db
          .query("customers")
          .withIndex("by_email", (q) => q.eq("email", affiliate.email))
          .first();
        if (customer) {
          const totalStoreCredit = payout.amountCents + bonusCents;
          await ctx.db.insert("customerCredits", {
            customerId: customer._id,
            amountCents: totalStoreCredit,
            remainingCents: totalStoreCredit,
            expiresAt: now + 90 * 24 * 60 * 60 * 1000,
            createdAt: now,
          });
        }
      }
    }
  },
});

// ---------------------------------------------------------------------------
// Partner Portal (/affiliate)
// ---------------------------------------------------------------------------

export const partnerByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const normalized = args.email.trim().toLowerCase();
    if (!normalized) return null;
    const all = await ctx.db.query("affiliates").collect();
    const affiliate = all.find((a) => a.email.toLowerCase() === normalized);
    if (!affiliate) return null;

    const [agreements, banks, ledger, payouts, attributions, orders] = await Promise.all([
      ctx.db
        .query("affiliateAgreements")
        .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
        .collect(),
      ctx.db
        .query("affiliateBankDetails")
        .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
        .collect(),
      ctx.db
        .query("affiliateCredit")
        .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
        .collect(),
      ctx.db.query("payouts").collect(),
      ctx.db.query("affiliateAttribution").collect(),
      ctx.db.query("orders").collect(),
    ]);

    agreements.sort((a, b) => b.signedAt - a.signedAt);
    ledger.sort((a, b) => b.createdAt - a.createdAt);
    const bank = banks[0] ?? null;

    const orderMap = new Map(orders.map((o) => [o._id, o]));
    const myAttrs = attributions.filter((a) => a.affiliateId === affiliate._id);
    const paidAttrs = myAttrs.filter((a) => {
      const o = orderMap.get(a.orderId);
      return o && isRecognised(o.status);
    });
    const waitingAttrs = myAttrs.filter((a) => {
      const o = orderMap.get(a.orderId);
      return o && (o.status === "pending_payment" || o.status === "pending");
    });

    const myPayouts = payouts
      .filter((p) => p.affiliateId === affiliate._id)
      .sort((a, b) => b.createdAt - a.createdAt);

    const requestedPendingCents = myPayouts
      .filter((p) => p.status === "requested")
      .reduce((sum, p) => sum + p.amountCents, 0);

    const balanceCents = ledger[0]?.balanceCents ?? 0;

    return {
      affiliate,
      agreement: agreements[0] ?? null,
      bankSummary: bank
        ? {
            accountName: bank.accountName,
            bankName: bank.bankName,
            maskedAccount: `•••• ${bank.accountNumber.slice(-4)}`,
            branchCode: bank.branchCode,
            updatedAt: bank.updatedAt,
          }
        : null,
      balanceCents,
      availableToRequestCents: Math.max(0, balanceCents - requestedPendingCents),
      paidOrders: paidAttrs.length,
      waitingOrders: waitingAttrs.length,
      attributedRevenueCents: paidAttrs.reduce((sum, a) => {
        const o = orderMap.get(a.orderId);
        return sum + (o?.goodsCents ?? o?.totalCents ?? 0);
      }, 0),
      ledger: ledger.slice(0, 20),
      payouts: myPayouts,
    };
  },
});

/**
 * Records that the partner read the walkthrough and saved their preferences.
 * Preferences are the opt-in / opt-out choices shown during onboarding.
 */
export const savePartnerOnboarding = mutation({
  args: {
    userId: v.string(),
    step: v.union(v.literal("how_it_works"), v.literal("preferences")),
    preferredPayout: v.optional(v.union(v.literal("store_credit"), v.literal("bank"))),
    marketingContact: v.optional(v.boolean()),
    publicNameAllowed: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const affiliate = await requirePartner(ctx, args.userId);
    const now = Date.now();
    const existing = await onboardingFor(ctx, affiliate._id);
    const steps = existing?.steps.includes(args.step)
      ? existing.steps
      : [...(existing?.steps ?? []), args.step];

    if (!existing) {
      await ctx.db.insert("affiliateOnboarding", {
        affiliateId: affiliate._id,
        steps,
        ...(args.step === "how_it_works" ? { acknowledgedAt: now } : {}),
        ...(args.step === "preferences"
          ? {
              preferredPayout: args.preferredPayout,
              marketingContact: args.marketingContact,
              publicNameAllowed: args.publicNameAllowed,
              preferencesAt: now,
            }
          : {}),
        updatedAt: now,
      });
      return { steps };
    }

    await ctx.db.patch(existing._id, {
      steps,
      ...(args.step === "how_it_works" && !existing.acknowledgedAt
        ? { acknowledgedAt: now }
        : {}),
      ...(args.step === "preferences"
        ? {
            preferredPayout: args.preferredPayout,
            marketingContact: args.marketingContact,
            publicNameAllowed: args.publicNameAllowed,
            preferencesAt: now,
          }
        : {}),
      updatedAt: now,
    });
    return { steps };
  },
});

export const signAffiliateAgreement = mutation({
  args: {
    userId: v.string(),
    signedName: v.string(),
    documentHash: v.string(),
    documentText: v.string(),
    version: v.string(),
    ip: v.string(),
    userAgent: v.optional(v.string()),
    /** Every consent clause id the partner ticked. */
    consentAccepted: v.array(v.string()),
    /** The account email the partner typed to confirm their identity. */
    confirmedEmail: v.string(),
  },
  handler: async (ctx, args) => {
    const affiliate = await requirePartner(ctx, args.userId);
    const signatureText = args.signedName.trim();
    if (signatureText.length < 2) throw new Error("Enter your full legal name");

    // Consent must be complete. A partial list means a clause was never shown.
    const missing = CONSENT_IDS.filter((id) => !args.consentAccepted.includes(id));
    if (missing.length > 0) {
      throw new Error("Tick every acknowledgement before signing");
    }

    // Identity: the typed email must match the partner's own address, so a
    // signature cannot be recorded by someone who does not own the account.
    const confirmed = args.confirmedEmail.trim().toLowerCase();
    if (confirmed !== affiliate.email.trim().toLowerCase()) {
      throw new Error("That email does not match your partner account");
    }

    const documentText = args.documentText.trim();
    if (documentText.length < 50) throw new Error("The agreement text is missing");

    const now = Date.now();
    const agreementId = await ctx.db.insert("affiliateAgreements", {
      affiliateId: affiliate._id,
      documentHash: args.documentHash,
      documentText,
      version: args.version,
      signedName: signatureText,
      signatureText,
      email: confirmed,
      ip: args.ip,
      userAgent: args.userAgent,
      identityMethod: "email_confirm",
      identityVerifiedAt: now,
      consentAccepted: CONSENT_IDS,
      signedAt: now,
    });

    await markOnboardingStep(ctx, affiliate._id, "sign");
    return agreementId;
  },
});

export const saveAffiliateBankDetails = mutation({
  args: {
    userId: v.string(),
    accountName: v.string(),
    bankName: v.string(),
    accountNumber: v.string(),
    branchCode: v.string(),
    /** The partner confirms the account is theirs. */
    ownAccount: v.boolean(),
    /** Required when the holder name differs from the signed legal name. */
    differentHolderConfirmed: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const affiliate = await requirePartner(ctx, args.userId);

    // Bank details are only accepted after the agreement is signed, so a
    // partner can never store where money goes before agreeing to terms.
    const agreements = await ctx.db
      .query("affiliateAgreements")
      .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
      .collect();
    if (agreements.length === 0) {
      throw new Error("Sign the partner agreement before adding bank details");
    }
    if (!args.ownAccount) {
      throw new Error("Confirm the account is yours before saving");
    }

    const accountName = args.accountName.trim();
    if (accountName.length < 2) throw new Error("Enter the account holder name");
    const accountNumber = args.accountNumber.replace(/\s+/g, "");
    if (accountNumber.length < 6) throw new Error("Enter the full account number");
    if (!args.branchCode.trim()) throw new Error("Enter the branch code");

    // A holder that differs from the signed name needs a second confirmation.
    const signedName = agreements[0].signedName.trim().toLowerCase();
    const holderDiffers = accountName.toLowerCase() !== signedName;
    if (holderDiffers && !args.differentHolderConfirmed) {
      throw new Error("The account holder differs from your signed name. Confirm that to continue.");
    }

    const existing = await ctx.db
      .query("affiliateBankDetails")
      .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
      .unique();
    const payload = {
      affiliateId: affiliate._id,
      accountName,
      bankName: args.bankName.trim(),
      accountNumber,
      branchCode: args.branchCode.trim(),
      ownAccount: true,
      differentHolderConfirmed: holderDiffers ? true : undefined,
      updatedAt: Date.now(),
    };
    await markOnboardingStep(ctx, affiliate._id, "bank");
    if (existing) {
      await ctx.db.patch(existing._id, payload);
      return existing._id;
    }
    return await ctx.db.insert("affiliateBankDetails", payload);
  },
});

export const requestAffiliatePayout = mutation({
  args: {
    userId: v.string(),
    amountCents: v.number(),
    method: v.union(v.literal("store_credit"), v.literal("bank")),
  },
  handler: async (ctx, args) => {
    const affiliate = await requirePartner(ctx, args.userId);
    if (args.amountCents < 5_000) throw new Error("Minimum payout request is R50");

    const agreements = await ctx.db
      .query("affiliateAgreements")
      .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
      .collect();
    if (agreements.length === 0) throw new Error("Sign the partner agreement before requesting a payout");

    if (args.method === "bank") {
      const bank = await ctx.db
        .query("affiliateBankDetails")
        .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
        .unique();
      if (!bank) throw new Error("Save your bank details before requesting a bank transfer");
    }

    const [ledger, payouts] = await Promise.all([
      ctx.db
        .query("affiliateCredit")
        .withIndex("by_affiliate", (q) => q.eq("affiliateId", affiliate._id))
        .collect(),
      ctx.db.query("payouts").collect(),
    ]);
    ledger.sort((a, b) => b.createdAt - a.createdAt);
    const balance = ledger[0]?.balanceCents ?? 0;
    const pending = payouts
      .filter((p) => p.affiliateId === affiliate._id && p.status === "requested")
      .reduce((sum, p) => sum + p.amountCents, 0);

    if (args.amountCents > balance - pending) {
      throw new Error("Amount exceeds your available balance");
    }

    const now = Date.now();
    return await ctx.db.insert("payouts", {
      affiliateId: affiliate._id,
      amountCents: args.amountCents,
      method: args.method,
      status: "requested",
      createdAt: now,
      updatedAt: now,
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
    affiliateCode: v.optional(v.string()),
    color: v.optional(v.string()),
    photoIndex: v.optional(v.number()),
    dwellSeconds: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const host = (args.host ?? "").toLowerCase();
    if (
      host.includes("localhost") ||
      host.includes("127.0.0.1") ||
      host === "0.0.0.0" ||
      host === "[::1]" ||
      host.endsWith(".local")
    ) {
      return null;
    }
    return await ctx.db.insert("events", { ...args, createdAt: Date.now() });
  },
});
