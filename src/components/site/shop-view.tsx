import Link from "next/link";
import type { Product } from "@/data/products";
import { ProductCard } from "@/components/site/product-card";
import { WomensComingSoon } from "@/components/site/womens-coming-soon";

const FILTERS = [
  { label: "All", href: "/shop" },
  { label: "Women", href: "/shop/female" },
  { label: "Men", href: "/shop/male" },
  { label: "Caps", href: "/shop?category=Caps" },
  { label: "Tees", href: "/shop?category=Tees" },
  { label: "Socks", href: "/shop?category=Socks" },
];

export function ShopView({
  title,
  products,
  gender,
  activeHref = "/shop",
}: {
  title: string;
  products: Product[];
  gender?: "female" | "male";
  activeHref?: string;
}) {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <p className="text-xs uppercase tracking-[0.22em] text-ink/50">Collection</p>
      <h1 className="mt-2 font-serif text-5xl tracking-tight">{title}</h1>
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        {FILTERS.map((filter) => {
          const active = filter.href === activeHref;
          return (
            <Link
              key={filter.href}
              href={filter.href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm ${
                active ? "border-ink bg-ink text-white" : "border-black/10 hover:bg-bone"
              }`}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>
      {gender === "female" ? (
        <div className="mt-8">
          <WomensComingSoon />
          <p className="mt-10 text-sm text-ink/70">
            Unisex essentials available now
            <span className="text-ink/40"> · {products.length} {products.length === 1 ? "piece" : "pieces"}</span>
          </p>
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink/50">{products.length} pieces</p>
      )}
      <div className={`grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 ${gender === "female" ? "mt-6" : "mt-8"}`}>
        {products.map((product) => (
          <ProductCard key={product.slug} product={product} />
        ))}
      </div>
    </main>
  );
}
