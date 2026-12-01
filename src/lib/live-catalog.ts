import { fetchQuery } from "convex/nextjs";
import { api } from "../../convex/_generated/api";
import type { Product } from "@/data/products";

export async function withLivePrices(products: Product[]): Promise<Product[]> {
  try {
    const live = await fetchQuery(api.catalog.listRange, {});
    const bySlug = new Map(live.map((product) => [product.slug, product]));
    return products
      .filter((product) => {
        const row = bySlug.get(product.slug);
        return !row || row.status === "live";
      })
      .map((product) => {
        const row = bySlug.get(product.slug);
        if (!row || row.price <= 0) return product;
        const price = row.onSale && row.salePrice ? row.salePrice : row.price;
        return { ...product, name: row.name, price, packEligible: row.packEligible };
      });
  } catch {
    return products;
  }
}
