import { fetchQuery } from "convex/nextjs";
import { notFound } from "next/navigation";
import { api } from "../../../../../convex/_generated/api";
import { ProductView } from "@/components/site/product-view";
import type { InternalReview } from "@/components/site/product-reviews";
import { getAllProducts, getProductBySlug } from "@/data/products";
import { withLivePrices } from "@/lib/live-catalog";

type Props = { params: Promise<{ slug: string }> };

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const allLocal = getAllProducts();
  const base = getProductBySlug(slug);
  const pool = await withLivePrices(allLocal);
  const product = pool.find((item) => item.slug === slug) ?? (base ? (await withLivePrices([base]))[0] : undefined);
  if (!product) notFound();

  const perSlug = await Promise.all(
    pool.map(async (item) => {
      const rows = await fetchQuery(api.desk.publishedReviews, { slug: item.slug }).catch(() => []);
      return rows.map(
        (r): InternalReview => ({
          _id: String(r._id),
          productSlug: item.slug,
          productName: item.name,
          rating: r.rating,
          title: r.title,
          body: r.body,
          authorName: r.authorName,
          createdAt: r.createdAt,
        }),
      );
    }),
  );

  const allReviews = perSlug.flat().sort((a, b) => b.createdAt - a.createdAt);
  const productReviews = allReviews.filter((r) => r.productSlug === product.slug);

  return (
    <ProductView
      product={product}
      reviews={productReviews}
      allReviews={allReviews}
    />
  );
}

export function generateStaticParams() {
  return getAllProducts().map((product) => ({ slug: product.slug }));
}
