import { fetchQuery } from "convex/nextjs";
import { api } from "../../convex/_generated/api";
import type { Product } from "@/data/products";

export async function withLivePrices(products: Product[]): Promise<Product[]> {
  try {
    const live = await fetchQuery(api.catalog.listRange, {});
    if (!live || live.length === 0) return products;
    const bySlug = new Map(live.map((product) => [product.slug, product]));

    const merged = products.map((product) => {
      if (!bySlug.has(product.slug)) return product;
        const row = bySlug.get(product.slug);
        if (!row) return product;
        const effectivePrice =
          row.onSale && row.salePrice && row.salePrice > 0
            ? row.salePrice
            : row.price > 0
              ? row.price
              : product.price;
        const sizes = row.sizes && row.sizes.length > 0 ? row.sizes : product.sizes;
        const liveVariants =
          row.variants && row.variants.length > 0
            ? row.variants.map((v, idx) => ({
                colorName: v.name,
                colorId: v.colorId ?? String(idx + 1),
                src: v.src || product.variants[idx]?.src || product.representative.src,
                images: v.images.length > 0 ? v.images : [v.src || product.representative.src],
                accent: v.hex || "#0e0e0e",
                sellable: v.sellable,
              }))
            : [];
        const liveNames = new Set(liveVariants.map((variant) => variant.colorName.toLowerCase()));
        const variants = [
          ...liveVariants,
          ...product.variants.filter((variant) => !liveNames.has(variant.colorName.toLowerCase())),
        ];

        return {
          ...product,
          name: row.name || product.name,
          price: effectivePrice,
          packEligible: row.packEligible,
          sizes,
          variants,
          variantCount: variants.length,
          founderSellable: row.founderSellable,
        };
      });

    // Include any brand-new live products created directly in The Desk
    const localSlugs = new Set(products.map((p) => p.slug));
    for (const row of live) {
      if (localSlugs.has(row.slug) || row.price <= 0) continue;
      const effectivePrice = row.onSale && row.salePrice && row.salePrice > 0 ? row.salePrice : row.price;
      merged.push({
        slug: row.slug,
        name: row.name,
        productCode: row.slug.toUpperCase(),
        gender: (row.gender as Product["gender"]) || "unisex",
        category: row.category || "Tees",
        sizes: row.sizes.length > 0 ? row.sizes : ["S", "M", "L", "XL"],
        variantCount: row.variants.length,
        representative: row.representative,
        accent: row.accent || "#0e0e0e",
        price: effectivePrice,
        cost: 0,
        packEligible: row.packEligible,
        tapstitchUrl: "",
        diskFolder: "",
        aliasUsed: false,
        variants: row.variants.map((v, idx) => ({
          colorName: v.name,
          colorId: v.colorId ?? String(idx + 1),
          src: v.src || row.representative.src,
          images: v.images.length > 0 ? v.images : [v.src || row.representative.src],
          accent: v.hex || "#0e0e0e",
        })),
      });
    }

    return merged.length > 0 ? merged : products;
  } catch {
    return products;
  }
}
