import { HomeView } from "@/components/site/home-view";
import { getAllProducts } from "@/data/products";
import { withLivePrices } from "@/lib/live-catalog";

export default async function HomePage() {
  const products = await withLivePrices(getAllProducts());
  return <HomeView products={products} />;
}
