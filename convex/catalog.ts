import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { assertStaffOrMachine } from "./lib/staff";

const PRICES: Record<string, { price: number; cost: number; packEligible: boolean; summary: string }> = {
  "runner-cap": {
    price: 450,
    cost: 180,
    packEligible: false,
    summary: "A five-panel runner cap with the OBT mark.",
  },
  "solid-color-t-shirt": {
    price: 550,
    cost: 210,
    packEligible: true,
    summary: "A solid colour tee, cut to move.",
  },
  "washed-cotton": {
    price: 650,
    cost: 260,
    packEligible: false,
    summary: "A washed cotton tee with a lived-in hand.",
  },
};

function publicProduct(product: {
  _id: unknown;
  slug: string;
  name: string;
  category: string;
  gender: string;
  sizes: string[];
  price?: number;
  salePrice?: number;
  onSale?: boolean;
  status?: string;
  packEligible?: boolean;
  summary?: string;
  description?: string;
  material?: string;
  fit?: string;
  representative: { colorName: string; src: string; width: number; height: number };
  accent: string;
}) {
  return {
    id: product._id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    gender: product.gender,
    sizes: product.sizes,
    price: product.price ?? 0,
    salePrice: product.salePrice,
    onSale: product.onSale ?? false,
    packEligible: product.packEligible ?? false,
    summary: product.summary ?? "",
    description: product.description ?? "",
    material: product.material ?? "",
    fit: product.fit ?? "",
    representative: product.representative,
    accent: product.accent,
    status: product.status ?? "live",
  };
}

export const listRange = query({
  args: {},
  handler: async (ctx) => {
    const products = await ctx.db.query("products").collect();
    const live = products.filter((product) => (product.status ?? "live") === "live" && product.active);
    live.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    const result = [];
    for (const product of live) {
      const variants = await ctx.db
        .query("productVariants")
        .withIndex("by_product", (q) => q.eq("productId", product._id))
        .collect();
      result.push({
        ...publicProduct(product),
        variants: variants.map((variant) => ({
          id: variant._id,
          name: variant.colorName,
          hex: variant.hex ?? variant.accent,
          src: variant.src,
          images: variant.images,
          sortOrder: variant.sortOrder ?? 0,
        })),
      });
    }
    return result;
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const product = await ctx.db
      .query("products")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
    if (!product || (product.status ?? "live") !== "live" || !product.active) return null;
    const variants = await ctx.db
      .query("productVariants")
      .withIndex("by_product", (q) => q.eq("productId", product._id))
      .collect();
    return {
      ...publicProduct(product),
      variants: variants.map((variant) => ({
        id: variant._id,
        name: variant.colorName,
        hex: variant.hex ?? variant.accent,
        src: variant.src,
        images: variant.images,
      })),
    };
  },
});

export const listForDesk = query({
  args: { secret: v.string() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const products = await ctx.db.query("products").collect();
    const lines = await ctx.db.query("orderItems").collect();
    const orders = await ctx.db.query("orders").collect();
    const recognised = new Set(
      orders.filter((order) => ["paid", "packing", "shipped", "delivered"].includes(order.status)).map((order) => order._id),
    );
    return Promise.all(
      products.map(async (product) => {
        const variants = await ctx.db
          .query("productVariants")
          .withIndex("by_product", (q) => q.eq("productId", product._id))
          .collect();
        const sold = lines.filter((line) => line.productSlug === product.slug && recognised.has(line.orderId));
        const qty = sold.reduce((sum, line) => sum + line.quantity, 0);
        const revenue = sold.reduce((sum, line) => sum + line.lineTotalCents, 0);
        const cost = sold.reduce((sum, line) => sum + (line.unitCost ?? 0) * line.quantity, 0);
        return { ...product, variants, soldQty: qty, revenueCents: revenue, costCents: cost };
      }),
    );
  },
});

export const upsertProduct = mutation({
  args: {
    secret: v.string(),
    id: v.optional(v.id("products")),
    slug: v.string(),
    name: v.string(),
    summary: v.optional(v.string()),
    description: v.optional(v.string()),
    material: v.optional(v.string()),
    fit: v.optional(v.string()),
    price: v.number(),
    cost: v.number(),
    status: v.union(v.literal("live"), v.literal("draft"), v.literal("archived")),
    onSale: v.boolean(),
    salePrice: v.optional(v.number()),
    packEligible: v.boolean(),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const now = Date.now();
    const patch = {
      slug: args.slug,
      name: args.name,
      summary: args.summary,
      description: args.description,
      material: args.material,
      fit: args.fit,
      price: args.price,
      cost: args.cost,
      status: args.status,
      onSale: args.onSale,
      salePrice: args.salePrice,
      packEligible: args.packEligible,
      active: args.status !== "archived",
      updatedAt: now,
    };
    if (args.id) {
      await ctx.db.patch(args.id, patch);
      return args.id;
    }
    return await ctx.db.insert("products", {
      ...patch,
      productCode: args.slug.toUpperCase(),
      gender: "unisex",
      category: "Tees",
      sizes: [],
      variantCount: 0,
      representative: { colorName: "Black", src: "", width: 1, height: 1 },
      accent: "#1a1a1a",
      tapstitchUrl: "",
      createdAt: now,
    });
  },
});

export const applyShelfPrices = mutation({
  args: {},
  handler: async (ctx) => {
    const products = await ctx.db.query("products").collect();
    let updated = 0;
    for (const product of products) {
      const price = PRICES[product.slug];
      if (!price) continue;
      await ctx.db.patch(product._id, {
        price: price.price,
        cost: price.cost,
        packEligible: price.packEligible,
        status: "live",
        onSale: false,
        summary: price.summary,
        sortOrder: updated,
        updatedAt: Date.now(),
      });
      const variants = await ctx.db
        .query("productVariants")
        .withIndex("by_product", (q) => q.eq("productId", product._id))
        .collect();
      let order = 0;
      for (const variant of variants) {
        await ctx.db.patch(variant._id, { hex: variant.accent, sortOrder: order });
        order += 1;
      }
      const sizes = await ctx.db
        .query("productSizes")
        .withIndex("by_product", (q) => q.eq("productId", product._id))
        .collect();
      if (sizes.length === 0) {
        for (let index = 0; index < product.sizes.length; index += 1) {
          await ctx.db.insert("productSizes", {
            productId: product._id,
            label: product.sizes[index],
            sortOrder: index,
          });
        }
      }
      updated += 1;
    }
    return { updated };
  },
});
