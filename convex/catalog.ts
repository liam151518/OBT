import { internalMutation, mutation, query, type QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { assertStaffOrMachine, isRecognised } from "./lib/staff";
import { stockMap } from "./lib/stock";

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
    packEligible: true,
    summary: "A washed cotton tee with a lived-in hand.",
  },
  "crew-socks": {
    price: 200,
    cost: 80,
    packEligible: false,
    summary: "A ribbed white crew sock with the OBT mark.",
  },
};

async function resolveProductDetails(ctx: QueryCtx, productId: Id<"products">, fallbackSizes: string[]) {
  const [variants, sizes, photos] = await Promise.all([
    ctx.db
      .query("productVariants")
      .withIndex("by_product", (q) => q.eq("productId", productId))
      .collect(),
    ctx.db
      .query("productSizes")
      .withIndex("by_product", (q) => q.eq("productId", productId))
      .collect(),
    ctx.db
      .query("productPhotos")
      .withIndex("by_product", (q) => q.eq("productId", productId))
      .collect(),
  ]);

  variants.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  sizes.sort((a, b) => a.sortOrder - b.sortOrder);
  photos.sort((a, b) => a.sortOrder - b.sortOrder);

  const resolvedPhotos = await Promise.all(
    photos.map(async (photo) => {
      const url = photo.storageId ? await ctx.storage.getUrl(photo.storageId) : (photo.path ?? null);
      return {
        id: photo._id,
        variantId: photo.variantId ?? null,
        url: url ?? "",
        sortOrder: photo.sortOrder,
      };
    }),
  );

  const validPhotos = resolvedPhotos.filter((p) => Boolean(p.url));
  const resolvedSizes = sizes.length > 0 ? sizes.map((s) => s.label) : fallbackSizes;

  const resolvedVariants = variants.map((variant, idx) => {
    const extraPhotos = validPhotos.filter((p) => p.variantId === variant._id).map((p) => p.url);
    const mergedImages = extraPhotos.length > 0 ? [...extraPhotos, ...variant.images.filter((img) => !extraPhotos.includes(img))] : variant.images;
    return {
      id: variant._id,
      name: variant.colorName,
      colorId: variant.colorId,
      hex: variant.hex ?? variant.accent,
      src: mergedImages[0] ?? variant.src,
      images: mergedImages,
      sortOrder: variant.sortOrder ?? idx,
      stockBySize: stockMap(variant.stockBySize, resolvedSizes),
    };
  });

  return {
    variants: resolvedVariants,
    sizes: resolvedSizes,
    photos: validPhotos,
  };
}

function publishCatalog(details: {
  variants: Array<{
    id: string;
    name: string;
    colorId: string;
    hex: string;
    src: string;
    images: string[];
    sortOrder: number;
    stockBySize: Record<string, number>;
  }>;
  sizes: string[];
  photos: unknown;
}) {
  const founderSellable = Object.fromEntries(
    details.sizes.map((size) => [
      size,
      details.variants.every((variant) => (variant.stockBySize[size] ?? 0) > 0),
    ]),
  );
  return {
    variants: details.variants.map(({ stockBySize, ...variant }) => ({
      ...variant,
      sellable: Object.fromEntries(
        Object.entries(stockBySize).map(([size, qty]) => [
          size,
          { single: qty > 0, pack3: qty >= 3, pack5: qty >= 5 },
        ]),
      ),
    })),
    founderSellable,
  };
}

function publicProduct(
  product: {
    _id: Id<"products">;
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
    sortOrder?: number;
    representative: { colorName: string; src: string; width: number; height: number };
    accent: string;
  },
  resolvedSizes: string[],
) {
  return {
    id: product._id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    gender: product.gender,
    sizes: resolvedSizes,
    price: product.price ?? 0,
    salePrice: product.salePrice,
    onSale: product.onSale ?? false,
    packEligible: product.packEligible ?? false,
    summary: product.summary ?? "",
    description: product.description ?? "",
    material: product.material ?? "",
    fit: product.fit ?? "",
    sortOrder: product.sortOrder ?? 0,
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
      const details = await resolveProductDetails(ctx, product._id, product.sizes);
      const published = publishCatalog(details);
      result.push({
        ...publicProduct(product, details.sizes),
        variants: published.variants,
        founderSellable: published.founderSellable,
        photos: details.photos,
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
    const details = await resolveProductDetails(ctx, product._id, product.sizes);
    const published = publishCatalog(details);
    return {
      ...publicProduct(product, details.sizes),
      variants: published.variants,
      founderSellable: published.founderSellable,
      photos: details.photos,
    };
  },
});

export const listForDesk = query({
  args: { secret: v.string() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const [products, lines, orders] = await Promise.all([
      ctx.db.query("products").collect(),
      ctx.db.query("orderItems").collect(),
      ctx.db.query("orders").collect(),
    ]);
    products.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    const recognised = new Set(orders.filter((order) => isRecognised(order.status)).map((order) => order._id));
    return Promise.all(
      products.map(async (product) => {
        const details = await resolveProductDetails(ctx, product._id, product.sizes);
        const sold = lines.filter((line) => line.productSlug === product.slug && recognised.has(line.orderId));
        const qty = sold.reduce((sum, line) => sum + line.quantity, 0);
        const revenue = sold.reduce((sum, line) => sum + line.lineTotalCents, 0);
        const cost = sold.reduce((sum, line) => {
          const rawCost = line.unitCost ?? 0;
          const unitCostCents = rawCost > 0 && rawCost < 1_000 ? rawCost * 100 : rawCost;
          return sum + unitCostCents * line.quantity;
        }, 0);
        return {
          ...product,
          resolvedSizes: details.sizes,
          variants: details.variants,
          photos: details.photos,
          soldQty: qty,
          revenueCents: revenue,
          costCents: cost,
        };
      }),
    );
  },
});

export const getForDesk = query({
  args: { secret: v.string(), id: v.id("products") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const product = await ctx.db.get(args.id);
    if (!product) return null;
    const [details, lines, orders] = await Promise.all([
      resolveProductDetails(ctx, product._id, product.sizes),
      ctx.db.query("orderItems").withIndex("by_slug", (q) => q.eq("productSlug", product.slug)).collect(),
      ctx.db.query("orders").collect(),
    ]);
    const recognised = new Set(orders.filter((order) => isRecognised(order.status)).map((order) => order._id));
    const sold = lines.filter((line) => recognised.has(line.orderId));
    const qty = sold.reduce((sum, line) => sum + line.quantity, 0);
    const revenue = sold.reduce((sum, line) => sum + line.lineTotalCents, 0);
    const cost = sold.reduce((sum, line) => {
      const rawCost = line.unitCost ?? 0;
      const unitCostCents = rawCost > 0 && rawCost < 1_000 ? rawCost * 100 : rawCost;
      return sum + unitCostCents * line.quantity;
    }, 0);
    return {
      ...product,
      resolvedSizes: details.sizes,
      variants: details.variants,
      photos: details.photos,
      soldQty: qty,
      revenueCents: revenue,
      costCents: cost,
    };
  },
});

export const upsertProduct = mutation({
  args: {
    secret: v.string(),
    id: v.optional(v.id("products")),
    slug: v.string(),
    name: v.string(),
    category: v.optional(v.string()),
    gender: v.optional(v.union(v.literal("female"), v.literal("male"), v.literal("unisex"))),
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
    sortOrder: v.optional(v.number()),
    sizes: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const now = Date.now();
    const patch = {
      slug: args.slug.trim().toLowerCase(),
      name: args.name.trim(),
      ...(args.category ? { category: args.category } : {}),
      ...(args.gender ? { gender: args.gender } : {}),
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
      ...(typeof args.sortOrder === "number" ? { sortOrder: args.sortOrder } : {}),
      ...(args.sizes ? { sizes: args.sizes } : {}),
      active: args.status !== "archived",
      updatedAt: now,
    };

    let productId = args.id;
    if (productId) {
      await ctx.db.patch(productId, patch);
    } else {
      const sizeList = args.sizes ?? ["S", "M", "L", "XL"];
      productId = await ctx.db.insert("products", {
        ...patch,
        productCode: args.slug.toUpperCase(),
        gender: args.gender ?? "unisex",
        category: args.category ?? "Tees",
        sizes: sizeList,
        variantCount: 0,
        representative: { colorName: "Black", src: "/products/solid-color-t-shirt-black-1.webp", width: 1200, height: 1500 },
        accent: "#0e0e0e",
        tapstitchUrl: "",
        createdAt: now,
      });
    }

    if (args.sizes && productId) {
      const existingSizes = await ctx.db
        .query("productSizes")
        .withIndex("by_product", (q) => q.eq("productId", productId!))
        .collect();
      for (const s of existingSizes) await ctx.db.delete(s._id);
      for (let idx = 0; idx < args.sizes.length; idx += 1) {
        const label = args.sizes[idx].trim();
        if (!label) continue;
        await ctx.db.insert("productSizes", {
          productId,
          label,
          sortOrder: idx,
        });
      }
    }

    return productId;
  },
});

export const saveVariant = mutation({
  args: {
    secret: v.string(),
    productId: v.id("products"),
    variantId: v.optional(v.id("productVariants")),
    name: v.string(),
    hex: v.string(),
    src: v.optional(v.string()),
    sortOrder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const product = await ctx.db.get(args.productId);
    if (!product) throw new Error("Product not found");
    if (args.variantId) {
      const existing = await ctx.db.get(args.variantId);
      if (!existing) throw new Error("Variant not found");
      await ctx.db.patch(args.variantId, {
        colorName: args.name.trim(),
        hex: args.hex,
        accent: args.hex,
        ...(args.src ? { src: args.src, images: existing.images.length ? existing.images : [args.src] } : {}),
        ...(typeof args.sortOrder === "number" ? { sortOrder: args.sortOrder } : {}),
      });
      return args.variantId;
    }
    const siblings = await ctx.db
      .query("productVariants")
      .withIndex("by_product", (q) => q.eq("productId", args.productId))
      .collect();
    const hero = args.src || product.representative.src;
    const id = await ctx.db.insert("productVariants", {
      productId: args.productId,
      colorName: args.name.trim(),
      colorId: String(siblings.length + 1),
      src: hero,
      images: [hero],
      accent: args.hex,
      hex: args.hex,
      sortOrder: args.sortOrder ?? siblings.length,
    });
    await ctx.db.patch(args.productId, { variantCount: siblings.length + 1, updatedAt: Date.now() });
    return id;
  },
});

export const setVariantStock = mutation({
  args: {
    secret: v.string(),
    variantId: v.id("productVariants"),
    stockBySize: v.record(v.string(), v.number()),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const variant = await ctx.db.get(args.variantId);
    if (!variant) throw new Error("Colour not found");
    const next: Record<string, number> = {};
    for (const [size, qty] of Object.entries(args.stockBySize)) {
      const amount = Math.max(0, Math.round(qty));
      if (!Number.isFinite(amount)) continue;
      next[size] = amount;
    }
    await ctx.db.patch(variant._id, { stockBySize: next });
  },
});

export const seedDefaultStock = internalMutation({
  args: {},
  handler: async (ctx) => {
    const variants = await ctx.db.query("productVariants").collect();
    let updated = 0;
    for (const variant of variants) {
      const product = await ctx.db.get(variant.productId);
      if (!product) continue;
      const next = stockMap(variant.stockBySize, product.sizes);
      const same =
        product.sizes.every((size) => variant.stockBySize?.[size] === next[size]) &&
        Object.keys(variant.stockBySize ?? {}).length === product.sizes.length;
      if (same) continue;
      await ctx.db.patch(variant._id, { stockBySize: next });
      updated += 1;
    }
    return { updated };
  },
});

export const deleteVariant = mutation({
  args: { secret: v.string(), variantId: v.id("productVariants") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const variant = await ctx.db.get(args.variantId);
    if (!variant) return;
    await ctx.db.delete(args.variantId);
    const remaining = await ctx.db
      .query("productVariants")
      .withIndex("by_product", (q) => q.eq("productId", variant.productId))
      .collect();
    await ctx.db.patch(variant.productId, { variantCount: remaining.length, updatedAt: Date.now() });
  },
});

export const generateUploadUrl = mutation({
  args: { secret: v.string() },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    return await ctx.storage.generateUploadUrl();
  },
});

export const addProductPhoto = mutation({
  args: {
    secret: v.string(),
    productId: v.id("products"),
    variantId: v.optional(v.id("productVariants")),
    storageId: v.optional(v.id("_storage")),
    path: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const existing = await ctx.db
      .query("productPhotos")
      .withIndex("by_product", (q) => q.eq("productId", args.productId))
      .collect();
    const maxOrder = existing.reduce((max, p) => Math.max(max, p.sortOrder), -1);
    return await ctx.db.insert("productPhotos", {
      productId: args.productId,
      variantId: args.variantId,
      storageId: args.storageId,
      path: args.path,
      sortOrder: maxOrder + 1,
    });
  },
});

export const reorderProductPhoto = mutation({
  args: {
    secret: v.string(),
    photoId: v.id("productPhotos"),
    direction: v.union(v.literal("up"), v.literal("down")),
  },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const target = await ctx.db.get(args.photoId);
    if (!target) return;
    const all = await ctx.db
      .query("productPhotos")
      .withIndex("by_product", (q) => q.eq("productId", target.productId))
      .collect();
    all.sort((a, b) => a.sortOrder - b.sortOrder);
    const index = all.findIndex((p) => p._id === target._id);
    const swapIndex = args.direction === "up" ? index - 1 : index + 1;
    if (index < 0 || swapIndex < 0 || swapIndex >= all.length) return;
    const neighbor = all[swapIndex];
    await ctx.db.patch(target._id, { sortOrder: neighbor.sortOrder });
    await ctx.db.patch(neighbor._id, { sortOrder: target.sortOrder });
  },
});

export const deleteProductPhoto = mutation({
  args: { secret: v.string(), photoId: v.id("productPhotos") },
  handler: async (ctx, args) => {
    await assertStaffOrMachine(ctx, args.secret);
    const photo = await ctx.db.get(args.photoId);
    if (!photo) return;
    if (photo.storageId) {
      await ctx.storage.delete(photo.storageId).catch(() => null);
    }
    await ctx.db.delete(args.photoId);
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

const shelfVariant = v.object({
  colorName: v.string(),
  colorId: v.string(),
  src: v.string(),
  images: v.array(v.string()),
  accent: v.string(),
  sortOrder: v.number(),
});

export const syncShelfPieces = internalMutation({
  args: {
    pieces: v.array(
      v.object({
        slug: v.string(),
        name: v.string(),
        category: v.string(),
        gender: v.union(v.literal("female"), v.literal("male"), v.literal("unisex")),
        sizes: v.array(v.string()),
        price: v.number(),
        cost: v.number(),
        packEligible: v.boolean(),
        summary: v.string(),
        accent: v.string(),
        sortOrder: v.number(),
        representative: v.object({
          colorName: v.string(),
          src: v.string(),
          width: v.number(),
          height: v.number(),
        }),
        variants: v.array(shelfVariant),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const touched: string[] = [];
    for (const piece of args.pieces) {
      const existing = await ctx.db
        .query("products")
        .withIndex("by_slug", (q) => q.eq("slug", piece.slug))
        .unique();
      const productId = existing
        ? existing._id
        : await ctx.db.insert("products", {
            slug: piece.slug,
            name: piece.name,
            productCode: piece.slug.toUpperCase(),
            gender: piece.gender,
            category: piece.category,
            sizes: piece.sizes,
            variantCount: piece.variants.length,
            representative: piece.representative,
            accent: piece.accent,
            price: piece.price,
            cost: piece.cost,
            status: "live",
            onSale: false,
            packEligible: piece.packEligible,
            summary: piece.summary,
            sortOrder: piece.sortOrder,
            tapstitchUrl: "",
            active: true,
            createdAt: now,
            updatedAt: now,
          });

      if (existing) {
        await ctx.db.patch(productId, {
          name: piece.name,
          category: piece.category,
          gender: piece.gender,
          sizes: piece.sizes,
          price: piece.price,
          cost: piece.cost,
          packEligible: piece.packEligible,
          summary: piece.summary,
          status: "live",
          active: true,
          accent: existing.accent || piece.accent,
          sortOrder: existing.sortOrder ?? piece.sortOrder,
          updatedAt: now,
        });
      }

      const current = await ctx.db
        .query("productVariants")
        .withIndex("by_product", (q) => q.eq("productId", productId))
        .collect();
      for (const variant of piece.variants) {
        const match = current.find(
          (row) => row.colorName.toLowerCase() === variant.colorName.toLowerCase(),
        );
        if (match) {
          await ctx.db.patch(match._id, {
            colorId: variant.colorId,
            src: variant.src,
            images: variant.images,
            accent: variant.accent,
            hex: variant.accent,
            sortOrder: variant.sortOrder,
          });
        } else {
          await ctx.db.insert("productVariants", {
            productId,
            colorName: variant.colorName,
            colorId: variant.colorId,
            src: variant.src,
            images: variant.images,
            accent: variant.accent,
            hex: variant.accent,
            sortOrder: variant.sortOrder,
          });
        }
      }

      const variants = await ctx.db
        .query("productVariants")
        .withIndex("by_product", (q) => q.eq("productId", productId))
        .collect();
      await ctx.db.patch(productId, { variantCount: variants.length, updatedAt: now });

      if (!existing) {
        for (let index = 0; index < piece.sizes.length; index += 1) {
          await ctx.db.insert("productSizes", {
            productId,
            label: piece.sizes[index],
            sortOrder: index,
          });
        }
      }
      touched.push(piece.slug);
    }
    return { touched };
  },
});
