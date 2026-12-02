import { fetchQuery } from "convex/nextjs";
import { notFound } from "next/navigation";
import { api } from "../../../../../convex/_generated/api";
import { ProductView } from "@/components/site/product-view";
import { getAllProducts, getProductBySlug } from "@/data/products";
import { withLivePrices } from "@/lib/live-catalog";

type Props = { params: Promise<{ slug: string }> };

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const base = getProductBySlug(slug);
  const pool = await withLivePrices(base ? [base] : getAllProducts());
  const product = pool.find((item) => item.slug === slug);
  if (!product) notFound();

  const reviews = await fetchQuery(api.desk.publishedReviews, { slug }).catch(() => []);
  return <ProductView product={product} reviews={reviews} />;
}

export function generateStaticParams() {
  return getAllProducts().map((product) => ({ slug: product.slug }));
}
