/**
 * Convex schema for OBT Apparel.
 *
 * Initial slice (2026-06-26):
 *   - users                — placeholder for future auth (Clerk/WorkOS)
 *   - products             — product catalog (mirrors src/data/products.ts)
 *   - productVariants      — color/size variants per product
 *   - carts                — one cart per user OR guest session
 *   - cartItems            — line items in a cart
 *   - orders               — completed purchases (post-checkout)
 *   - orderItems           — line items in an order (snapshot at purchase)
 *   - contactSubmissions   — messages from the /contact page form
 *
 * Schema design notes:
 *   - Flat, relational (per Convex best practices): no nested arrays of
 *     objects inside product rows. Variants live in their own table.
 *   - Every foreign key is indexed (per schema-design rule).
 *   - Money is stored as `number` (cents) to avoid float drift.
 *   - `orders` + `orderItems` snapshot the cart at purchase time so
 *     later edits to product names/prices don't change historical orders.
 */

import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ---------------------------------------------------------------------------
  // users — placeholder for future auth. Auth is intentionally deferred
  // (Clerk or WorkOS TBD). When auth lands we'll populate `clerkId` (or
  // `workosId`) from the identity provider, and read it back to resolve
  // the Convex user from `ctx.auth.getUserIdentity()`.
  // ---------------------------------------------------------------------------
  users: defineTable({
    /** Stable ID from the identity provider (e.g. Clerk user id).
     *  Empty string until auth is wired up. */
    externalId: v.string(),
    /** Display name — pulled from identity provider when auth lands. */
    name: v.string(),
    /** Email — also from the identity provider. */
    email: v.string(),
    /** Role. "customer" by default; "admin" for staff who can edit
     *  the product catalog. */
    role: v.union(v.literal("customer"), v.literal("admin")),
    /** When the user record was first created (ms since epoch). */
    createdAt: v.number(),
  })
    .index("by_external_id", ["externalId"])
    .index("by_email", ["email"]),

  // ---------------------------------------------------------------------------
  // products — the catalog. Mirrors the shape of `Product` in
  // src/data/products.ts so the frontend can swap data sources without
  // changing component code.
  // ---------------------------------------------------------------------------
  products: defineTable({
    /** kebab-case slug, unique. e.g. "halter-bra" */
    slug: v.string(),
    /** Display name. e.g. "Halter Bra" */
    name: v.string(),
    /** Tapstitch SKU. e.g. "WT0063" */
    productCode: v.string(),
    /** Catalog gender — drives /shop/[gender] filtering. */
    gender: v.union(v.literal("female"), v.literal("male"), v.literal("unisex")),
    /** Catalog category string, e.g. "Bras", "Tees", "Bodysuits".
     *  Used by the size guide to pick measurement columns. */
    category: v.string(),
    /** Adult sizes in stock order, e.g. ["S","M","L","XL","2XL"]. */
    sizes: v.array(v.string()),
    /** How many color variants this product has on Tapstitch. */
    variantCount: v.number(),
    /** The single variant shown in the landing scatter + shop grid.
     *  Stored as a denormalized reference so the grid doesn't need a
     *  second query per tile. */
    representative: v.object({
      colorName: v.string(),
      /** Public URL of the hero image, e.g.
       *  "/products/female-halter-bra-pink-1.png". */
      src: v.string(),
      width: v.number(),
      height: v.number(),
    }),
    /** Hex color used to retint the background shader on hover/focus. */
    accent: v.string(),
    /** Tapstitch Design URL — the eventual "Buy" link. */
    tapstitchUrl: v.string(),
    /** Optional longer marketing description. Empty for now; can be
     *  populated from the catalog later. */
    description: v.optional(v.string()),
    summary: v.optional(v.string()),
    material: v.optional(v.string()),
    fit: v.optional(v.string()),
    /** Shelf price in major Rand units. */
    price: v.optional(v.number()),
    /** Unit cost in major Rand units. Never returned by public queries. */
    cost: v.optional(v.number()),
    status: v.optional(v.union(v.literal("live"), v.literal("draft"), v.literal("archived"))),
    onSale: v.optional(v.boolean()),
    salePrice: v.optional(v.number()),
    sortOrder: v.optional(v.number()),
    packEligible: v.optional(v.boolean()),
    active: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
  })
    .index("by_slug", ["slug"])
    .index("by_gender", ["gender"])
    .index("by_gender_and_active", ["gender", "active"])
    .index("by_product_code", ["productCode"]),

  // ---------------------------------------------------------------------------
  // productVariants — color variants of a product. One row per
  // (productId, colorName). The `images` array holds all mockup URLs
  // for that variant (front, back, etc.) in display order.
  // ---------------------------------------------------------------------------
  productVariants: defineTable({
    productId: v.id("products"),
    /** Color display name. e.g. "Black", "Sky Blue". */
    colorName: v.string(),
    /** Tapstitch color id (numeric string). */
    colorId: v.string(),
    /** Public URL of the FIRST (hero) image for this variant. */
    src: v.string(),
    /** ALL images for this variant in display order (front → back, etc.). */
    images: v.array(v.string()),
    /** Hex accent for the variant — used to retint the shader on the
     *  product detail page when this variant is selected. */
    accent: v.string(),
    hex: v.optional(v.string()),
    sortOrder: v.optional(v.number()),
    stockBySize: v.optional(v.record(v.string(), v.number())),
  })
    .index("by_product", ["productId"])
    .index("by_product_and_color", ["productId", "colorName"]),

  // ---------------------------------------------------------------------------
  // carts — one cart per authenticated user OR guest session.
  // `userId` and `sessionId` are mutually exclusive in practice but both
  // are nullable so a guest can convert to a logged-in user without
  // losing their cart.
  // ---------------------------------------------------------------------------
  carts: defineTable({
    userId: v.optional(v.id("users")),
    /** Browser-stable random id used as the cart key for guest
     *  (unauthenticated) shoppers. Set client-side and persisted to
     *  localStorage. */
    sessionId: v.optional(v.string()),
    /** Last activity timestamp — used to expire stale carts. */
    updatedAt: v.number(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_session", ["sessionId"]),

  // ---------------------------------------------------------------------------
  // cartItems — line items. Each row is (cartId, productId, colorName,
  // size, quantity). We do NOT store the unit price here because
  // product.price can change — when the order is created we snapshot
  // the price into orderItems.
  // ---------------------------------------------------------------------------
  cartItems: defineTable({
    cartId: v.id("carts"),
    productId: v.id("products"),
    /** Color chosen for this line. Free text so it survives variant
     *  renames (snapshot semantics). */
    colorName: v.string(),
    /** Size chosen for this line. Free text. */
    size: v.string(),
    quantity: v.number(),
  })
    .index("by_cart", ["cartId"])
    .index("by_cart_and_product", ["cartId", "productId"]),

  // ---------------------------------------------------------------------------
  // orders — completed purchases. Once an order is created the cart is
  // cleared and the order is the source of truth for the purchase.
  // ---------------------------------------------------------------------------
  orders: defineTable({
    /** The user who placed the order. null for guest checkouts. */
    userId: v.optional(v.id("users")),
    /** Session id used during checkout, for guest order lookups. */
    sessionId: v.optional(v.string()),
    /** Status. `pending` while payment is processing, `paid` once
     *  confirmed by the payment provider, `cancelled` / `refunded` for
     *  terminal states. */
    status: v.union(
      v.literal("pending"),
      v.literal("pending_payment"),
      v.literal("paid"),
      v.literal("packing"),
      v.literal("shipped"),
      v.literal("delivered"),
      v.literal("cancelled"),
      v.literal("refunded"),
      v.literal("refund_needed"),
    ),
    reference: v.optional(v.string()),
    customerId: v.optional(v.id("customers")),
    paymentId: v.optional(v.string()),
    goodsCents: v.optional(v.number()),
    shelfGoodsCents: v.optional(v.number()),
    packSavingsCents: v.optional(v.number()),
    discountCents: v.optional(v.number()),
    discountKind: v.optional(v.union(v.literal("affiliate"), v.literal("broadcast"), v.literal("keep_offer"))),
    creditSpentCents: v.optional(v.number()),
    earnedCreditCents: v.optional(v.number()),
    deliveryMethod: v.optional(v.union(v.literal("standard"), v.literal("insured"), v.literal("founder"))),
    shippingCents: v.optional(v.number()),
    affiliateId: v.optional(v.id("affiliates")),
    affiliateCode: v.optional(v.string()),
    payerName: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(
      v.object({
        line: v.string(),
        city: v.string(),
        province: v.string(),
        postalCode: v.string(),
      }),
    ),
    campaign: v.optional(v.any()),
    stockHeld: v.optional(v.boolean()),
    stockMoves: v.optional(
      v.array(
        v.object({
          slug: v.string(),
          color: v.string(),
          size: v.string(),
          units: v.number(),
        }),
      ),
    ),
    paidAt: v.optional(v.number()),
    /** Total in cents. Sum charged to the buyer. */
    totalCents: v.number(),
    /** Currency code. ISO 4217, e.g. "USD". */
    currency: v.string(),
    /** Optional shipping address (free-form for now; structured later). */
    shipping: v.optional(
      v.object({
        name: v.string(),
        line1: v.string(),
        line2: v.optional(v.string()),
        city: v.string(),
        region: v.string(),
        postalCode: v.string(),
        country: v.string(),
      }),
    ),
    /** Optional Tapstitch order id once we've dispatched the order to
     *  the fulfillment backend. */
    tapstitchOrderId: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_session", ["sessionId"])
    .index("by_status", ["status"])
    .index("by_reference", ["reference"])
    .index("by_customer", ["customerId"]),

  // ---------------------------------------------------------------------------
  // orderItems — snapshot of each line at purchase time. We store the
  // productName + unit price + line total so historical orders stay
  // accurate even if products are later renamed, repriced, or deleted.
  // ---------------------------------------------------------------------------
  orderItems: defineTable({
    orderId: v.id("orders"),
    productId: v.id("products"),
    /** Product name at time of purchase (snapshot). */
    productName: v.string(),
    /** Product slug at time of purchase (snapshot, for linking back). */
    productSlug: v.string(),
    colorName: v.string(),
    size: v.string(),
    /** Unit price in cents at time of purchase (snapshot). */
    unitPriceCents: v.number(),
    quantity: v.number(),
    /** unitPriceCents * quantity (snapshot). */
    lineTotalCents: v.number(),
    variantId: v.optional(v.string()),
    image: v.optional(v.string()),
    packSize: v.optional(v.number()),
    founderPack: v.optional(v.boolean()),
    unitCost: v.optional(v.number()),
  })
    .index("by_order", ["orderId"])
    .index("by_slug", ["productSlug"]),

  // ---------------------------------------------------------------------------
  // contactSubmissions — messages from the /contact page form.
  // Public, unauthenticated: a guest fills in name/email/message and
  // we store it for the team to read. Authenticated users (when auth
  // lands) can also submit; we capture their `userId` if present so
  // the team can reply from inside the dashboard.
  //
  // No PII is indexed (we never query by email) — `by_createdAt` is
  // the primary access pattern: list newest-first.
  // ---------------------------------------------------------------------------
  contactSubmissions: defineTable({
    /** Display name from the form. Not necessarily a real account. */
    name: v.string(),
    /** Reply-to email. Free text — no format validation server-side
     *  beyond what the browser enforces on the form input. */
    email: v.string(),
    /** Free-form message body. */
    message: v.string(),
    /** Optional — populated when an authenticated user submits. */
    userId: v.optional(v.id("users")),
    /** Browser UA string. Helps spot spam/abuse patterns later. */
    userAgent: v.optional(v.string()),
    /** When the submission was created (ms since epoch). */
    createdAt: v.number(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_user", ["userId"]),

  customers: defineTable({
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
    campaign: v.optional(v.any()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_email", ["email"]),

  productSizes: defineTable({
    productId: v.id("products"),
    label: v.string(),
    sortOrder: v.number(),
  }).index("by_product", ["productId"]),

  productPhotos: defineTable({
    productId: v.id("products"),
    variantId: v.optional(v.id("productVariants")),
    storageId: v.optional(v.id("_storage")),
    path: v.optional(v.string()),
    sortOrder: v.number(),
  }).index("by_product", ["productId"]),

  customerCredits: defineTable({
    customerId: v.id("customers"),
    orderId: v.optional(v.id("orders")),
    spentOnOrderId: v.optional(v.id("orders")),
    amountCents: v.number(),
    remainingCents: v.number(),
    expiresAt: v.number(),
    createdAt: v.number(),
  })
    .index("by_customer", ["customerId"])
    .index("by_order", ["orderId"]),

  tickets: defineTable({
    customerId: v.optional(v.id("customers")),
    orderId: v.optional(v.id("orders")),
    email: v.optional(v.string()),
    subject: v.string(),
    /** Set when the thread comes from a partner, so the desk can filter. */
    affiliateCode: v.optional(v.string()),
    status: v.union(v.literal("open"), v.literal("waiting"), v.literal("closed")),
    createdAt: v.number(),
    updatedAt: v.number(),
    firstResponseAt: v.optional(v.number()),
    closedAt: v.optional(v.number()),
    autoAnswered: v.optional(v.boolean()),
  }).index("by_created", ["createdAt"]),

  ticketMessages: defineTable({
    ticketId: v.id("tickets"),
    author: v.union(v.literal("customer"), v.literal("staff"), v.literal("ai")),
    body: v.string(),
    createdAt: v.number(),
  }).index("by_ticket", ["ticketId"]),

  reviews: defineTable({
    productSlug: v.string(),
    customerId: v.optional(v.id("customers")),
    orderId: v.optional(v.id("orders")),
    rating: v.number(),
    title: v.string(),
    body: v.string(),
    status: v.union(v.literal("pending"), v.literal("published"), v.literal("rejected")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_product", ["productSlug"])
    .index("by_status", ["status"]),

  reviewRequests: defineTable({
    orderId: v.id("orders"),
    productSlug: v.string(),
    createdAt: v.number(),
  }).index("by_order_and_slug", ["orderId", "productSlug"]),

  broadcasts: defineTable({
    title: v.string(),
    body: v.string(),
    code: v.optional(v.string()),
    discountPercent: v.optional(v.number()),
    startsAt: v.number(),
    endsAt: v.number(),
    createdAt: v.number(),
  }).index("by_ends", ["endsAt"]),

  banners: defineTable({
    label: v.string(),
    headline: v.string(),
    body: v.string(),
    linkText: v.string(),
    href: v.string(),
    image: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    theme: v.union(v.literal("dark"), v.literal("light"), v.literal("accent")),
    startsAt: v.number(),
    endsAt: v.number(),
    enabled: v.boolean(),
    sortOrder: v.number(),
  }),

  affiliates: defineTable({
    name: v.string(),
    email: v.string(),
    code: v.string(),
    discountPercent: v.number(),
    commissionPercent: v.number(),
    status: v.union(v.literal("active"), v.literal("paused")),
    notes: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_code", ["code"]),

  affiliateAttribution: defineTable({
    orderId: v.id("orders"),
    affiliateId: v.id("affiliates"),
    code: v.string(),
    discountCents: v.number(),
    commissionCents: v.number(),
    createdAt: v.number(),
  }).index("by_order", ["orderId"]),

  affiliateCredit: defineTable({
    affiliateId: v.id("affiliates"),
    orderId: v.optional(v.id("orders")),
    amountCents: v.number(),
    balanceCents: v.number(),
    type: v.union(v.literal("earned"), v.literal("granted"), v.literal("spent"), v.literal("adjusted")),
    note: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_affiliate", ["affiliateId"]),

  affiliateBankDetails: defineTable({
    affiliateId: v.id("affiliates"),
    accountName: v.string(),
    bankName: v.string(),
    accountNumber: v.string(),
    branchCode: v.string(),
    /** True when the partner confirmed the account is in their own name. */
    ownAccount: v.optional(v.boolean()),
    /** Set when the holder name differs from the signed legal name. */
    differentHolderConfirmed: v.optional(v.boolean()),
    updatedAt: v.number(),
  }).index("by_affiliate", ["affiliateId"]),

  affiliateAgreements: defineTable({
    affiliateId: v.id("affiliates"),
    documentHash: v.string(),
    version: v.string(),
    signedName: v.string(),
    ip: v.string(),
    signedAt: v.number(),
    /** The exact terms signed, so a later edit cannot alter what was agreed. */
    documentText: v.optional(v.string()),
    /** Verbatim typed signature. */
    signatureText: v.optional(v.string()),
    /** Account email the partner confirmed. */
    email: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    /** Which identity check was used: "email_confirm" or "clerk_session". */
    identityMethod: v.optional(v.string()),
    identityVerifiedAt: v.optional(v.number()),
    /** Each consent clause the partner ticked, in order. */
    consentAccepted: v.optional(v.array(v.string())),
  }).index("by_affiliate", ["affiliateId"]),

  affiliateOnboarding: defineTable({
    affiliateId: v.id("affiliates"),
    /** Per-step completion: how_it_works, preferences, sign, bank. */
    steps: v.array(v.string()),
    acknowledgedAt: v.optional(v.number()),
    preferredPayout: v.optional(v.union(v.literal("store_credit"), v.literal("bank"))),
    marketingContact: v.optional(v.boolean()),
    publicNameAllowed: v.optional(v.boolean()),
    preferencesAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_affiliate", ["affiliateId"]),

  payouts: defineTable({
    affiliateId: v.id("affiliates"),
    amountCents: v.number(),
    bonusCents: v.optional(v.number()),
    method: v.union(v.literal("store_credit"), v.literal("bank")),
    status: v.union(v.literal("requested"), v.literal("paid"), v.literal("rejected")),
    reason: v.optional(v.string()),
    proofPath: v.optional(v.string()),
    proofStorageId: v.optional(v.id("_storage")),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_status", ["status"]),

  events: defineTable({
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
    createdAt: v.number(),
  })
    .index("by_created", ["createdAt"])
    .index("by_name", ["name"]),
});
