import { ProductView } from "@/components/site/product-view";
import { getAllProducts, getProductBySlug } from "@/data/products";
import { withLivePrices } from "@/lib/live-catalog";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const base = getProductBySlug(slug);
  if (!base) notFound();
  const [product] = await withLivePrices([base]);
  if (!product) notFound();
  return <ProductView product={product} />;
}

export function generateStaticParams() {
  return getAllProducts().map((product) => ({ slug: product.slug }));
}
