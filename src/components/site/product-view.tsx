"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/data/products";
import { getAllProducts } from "@/data/products";
import { sizeChartFor } from "@/data/sizing";
import { trackShopEvent } from "@/lib/analytics-client";
import { addCartLine, openBagDrawer } from "@/lib/cart-store";
import { formatCents, formatShortDate } from "@/lib/format";
import { FOUNDER_NOTE, FOUNDER_RATE, PACK_TIERS, packRate, type PackSize } from "@/lib/order-summary";
import { ProductCard, productImages } from "@/components/site/product-card";
import { ProductGallery } from "@/components/site/product-gallery";

export type PublishedReviewItem = {
  _id: string;
  rating: number;
  title: string;
  body: string;
  authorName: string;
  createdAt: number;
};

export function ProductView({
  product,
  reviews = [],
}: {
  product: Product;
  reviews?: PublishedReviewItem[];
}) {
  const [color, setColor] = useState(product.representative.colorName);
  const [size, setSize] = useState<string | null>(null);
  const [packSize, setPackSize] = useState<PackSize>(1);
  const [founderPack, setFounderPack] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [openPanel, setOpenPanel] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "adding" | "added" | "error">("idle");
  const mountTimeRef = useRef<number>(Date.now());
  const maxScrollRef = useRef<number>(0);

  useEffect(() => {
    mountTimeRef.current = Date.now();
    maxScrollRef.current = 0;
    trackShopEvent("product_viewed", {
      slug: product.slug,
      name: product.name,
      price: product.price,
    });

    function onScroll() {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable > 0) {
        const pct = Math.min(100, Math.round((window.scrollY / scrollable) * 100));
        if (pct > maxScrollRef.current) maxScrollRef.current = pct;
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      const dwellSeconds = Math.round((Date.now() - mountTimeRef.current) / 1000);
      if (dwellSeconds >= 2) {
        trackShopEvent("product_engaged", {
          slug: product.slug,
          dwellSeconds,
          maxScrollPct: maxScrollRef.current,
        });
      }
    };
  }, [product.slug, product.name, product.price]);

  const variant = product.variants.find((item) => item.colorName === color) ?? product.variants[0];
  const images = useMemo(() => {
    const list = (variant?.images ?? []).filter(Boolean);
    return list.length > 0 ? list : productImages(product);
  }, [variant, product]);
  const chart = sizeChartFor(product.category, product.sizes);
  const related = getAllProducts()
    .filter((item) => item.gender === product.gender && item.slug !== product.slug)
    .slice(0, 2);
  const more = getAllProducts()
    .filter((item) => item.category === product.category && item.slug !== product.slug)
    .slice(0, 4);

  function onAdd() {
    if (!size) return;
    addCartLine({
      slug: product.slug,
      name: product.name,
      color: product.packEligible && founderPack ? product.variants.map((item) => item.colorName).join(", ") : color,
      size,
      qty: 1,
      packSize: product.packEligible && founderPack ? product.variants.length : product.packEligible ? packSize : 1,
      packEligible: product.packEligible,
      founderPack: product.packEligible && founderPack,
      founderColors: product.packEligible && founderPack ? product.variants.map((item) => item.colorName) : undefined,
      unitShelfCents: Math.round(product.price * 100),
      unitCostCents: Math.round(product.cost * 100),
      image: variant?.images[0] ?? product.representative.src,
    });
    setStatus("added");
    openBagDrawer();
  }

  const founderColors = product.variants.map((item) => ({
    name: item.colorName,
    src: item.images[0] || item.src || product.representative.src,
  }));
  const useFounder = product.packEligible && founderPack;
  const chosenPack = product.packEligible && !useFounder ? packSize : 1;
  const pieces = useFounder ? founderColors.length : chosenPack;
  const rate = product.packEligible ? (useFounder ? FOUNDER_RATE : packRate(chosenPack)) : 1;
  const unitCents = Math.round(product.price * 100);
  const shelfCents = unitCents * pieces;
  const payCents = Math.round(shelfCents * rate);
  const chosenTier = PACK_TIERS.find((tier) => tier.size === chosenPack) ?? PACK_TIERS[0];
  const frontImage = variant?.images[0] || variant?.src || product.representative.src;
  const addLabel =
    status === "added"
      ? "Added to bag"
      : status === "adding"
        ? "Adding…"
        : !size
          ? useFounder
            ? "Add Founder's Pack to bag"
            : product.packEligible && chosenPack > 1
              ? `Add ${chosenTier.label} to bag`
              : "Add to bag"
          : useFounder
            ? `Add Founder's Pack to bag · ${formatCents(payCents)}`
            : product.packEligible && chosenPack > 1
              ? `Add ${chosenTier.label} to bag · ${formatCents(payCents)}`
              : `Add to bag · ${formatCents(payCents)}`;

  return (
    <main className="bg-white">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] lg:gap-12">
        <ProductGallery
          key={color}
          images={images}
          alt={`${product.name} in ${color}`}
          index={imageIndex}
          onIndex={(nextIdx) => {
            setImageIndex(nextIdx);
            trackShopEvent("gallery_navigated", { slug: product.slug, photoIndex: nextIdx, color });
          }}
        />

        <div className="lg:pt-2">
          <h1 className="text-[32px] font-medium leading-tight tracking-tight text-ink">{product.name}</h1>
          <p className="mt-2 text-sm tabular-nums">
            {formatCents(payCents)}
            {rate < 1 ? <span className="ml-2 text-ink/40 line-through">{formatCents(shelfCents)}</span> : null}
          </p>
          <p className="mt-3 max-w-md text-[15px] leading-6 text-ink/80">
            {product.name} is cut to move with the body, not against it. Made for people who train with intention.
          </p>

          <ul className="mt-5 space-y-2 text-sm text-ink/80">
            <li>Designed for training, not for show.</li>
            <li>
              Questions on fit:{" "}
              <a href="mailto:hello@obtapparel.com" className="underline underline-offset-2">
                hello@obtapparel.com
              </a>
            </li>
          </ul>

          <p className="mt-6 text-sm font-medium">Color: {color}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {product.variants.map((item) => {
              const thumb = item.images[0] || item.src;
              const selected = item.colorName === color;
              return (
                <button
                  key={item.colorName}
                  type="button"
                  title={item.colorName}
                  onClick={() => {
                    setColor(item.colorName);
                    setImageIndex(0);
                    setStatus("idle");
                    trackShopEvent("variant_selected", { slug: product.slug, color: item.colorName });
                  }}
                  className={`h-14 w-14 overflow-hidden bg-white ${selected ? "outline outline-1 outline-ink" : ""}`}
                >
                  {thumb ? (
                    <Image src={thumb} alt={item.colorName} width={80} height={100} className="h-full w-full object-contain" />
                  ) : (
                    <span className="block h-full w-full" style={{ background: item.accent }} />
                  )}
                </button>
              );
            })}
          </div>

          {product.packEligible ? (
            <div className="mt-6">
              <p className="text-sm font-medium">Choose your bundle</p>
              <div className="mt-3 grid gap-2">
                {PACK_TIERS.map((tier) => {
                  const selected = packSize === tier.size;
                  const shelf = unitCents * tier.size;
                  const pay = Math.round(shelf * tier.rate);
                  const each = Math.round(pay / tier.size);
                  const save = shelf - pay;
                  return (
                    <button
                      key={tier.size}
                      type="button"
                      onClick={() => {
                        setFounderPack(false);
                        setPackSize(tier.size);
                        trackShopEvent("pack_selected", { slug: product.slug, packSize: tier.size });
                      }}
                      aria-pressed={selected && !useFounder}
                      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                        selected && !useFounder ? "border-ink bg-bone" : "border-black/10 bg-white hover:border-ink/30"
                      }`}
                    >
                      <TeeStack srcs={Array.from({ length: tier.size }, () => frontImage)} />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="whitespace-nowrap text-sm font-medium">{tier.label}</span>
                          {tier.badge ? (
                            <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-white">
                              {tier.badge}
                            </span>
                          ) : null}
                        </span>
                        {tier.discountPercent > 0 ? (
                          <span className="mt-1 block text-[11px] font-medium leading-4 text-ember">
                            {tier.size === 5 ? "Save 20% · 1 tee free" : `Save ${tier.discountPercent}%`}
                          </span>
                        ) : null}
                        <span className="mt-1 block text-xs leading-5 text-ink/60">
                          {tier.size === 5 ? "5 tees · R150 credit" : tier.size === 3 ? "3 tees · free delivery" : "1 tee"}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-sm font-medium tabular-nums">{formatCents(each)} / tee</span>
                        <span className="mt-0.5 block text-xs tabular-nums text-ink/60">{formatCents(pay)}</span>
                        {save > 0 ? (
                          <>
                            <span className="block text-xs tabular-nums text-ink/40 line-through">{formatCents(shelf)}</span>
                            <span className="block text-[11px] font-medium tabular-nums text-ember">Save {formatCents(save)}</span>
                          </>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setFounderPack(true)}
                  aria-pressed={useFounder}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                    useFounder ? "border-ink bg-bone" : "border-black/10 bg-white hover:border-ink/30"
                  }`}
                >
                  <TeeStack srcs={founderColors.map((item) => item.src)} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="whitespace-nowrap text-sm font-medium">Founder&apos;s Pack</span>
                      <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-white">
                        Numbered
                      </span>
                    </span>
                    <span className="mt-1 block text-[11px] font-medium leading-4 text-ember">Save 20%</span>
                    <span className="mt-1 block text-xs leading-5 text-ink/60">One of each color</span>
                    <span className="block text-xs leading-5 text-ink/60">Founder&apos;s note and certificate</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-medium tabular-nums">
                      {formatCents(Math.round((unitCents * founderColors.length * FOUNDER_RATE) / founderColors.length))} / tee
                    </span>
                    <span className="mt-0.5 block text-xs tabular-nums text-ink/60">
                      {formatCents(Math.round(unitCents * founderColors.length * FOUNDER_RATE))}
                    </span>
                    <span className="block text-xs tabular-nums text-ink/40 line-through">
                      {formatCents(unitCents * founderColors.length)}
                    </span>
                    <span className="block text-[11px] font-medium tabular-nums text-ember">
                      Save {formatCents(unitCents * founderColors.length - Math.round(unitCents * founderColors.length * FOUNDER_RATE))}
                    </span>
                  </span>
                </button>
              </div>
              {useFounder ? (
                <p className="mt-3 text-sm leading-6 text-ink/70">{FOUNDER_NOTE} The number is written when the order is placed.</p>
              ) : null}
            </div>
          ) : null}
          <p className="mt-6 text-sm font-medium">Size: {size ?? "Select"}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {product.sizes.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setSize(item);
                  setStatus("idle");
                }}
                className={`min-w-14 rounded-full border px-3 py-2 text-sm ${
                  size === item ? "border-ink bg-ink text-white" : "border-black/15 bg-white hover:border-ink/40"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onAdd}
            disabled={!size}
            className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-ink/25"
          >
            {addLabel}
          </button>
          {!size ? <p className="mt-2 text-sm text-ink/50">Choose a size to add this piece.</p> : null}
          {status === "error" ? <p className="mt-2 text-sm text-ember">Could not add that. Try again.</p> : null}

          {related.length > 0 ? (
            <div className="mt-8">
              <p className="text-sm font-medium">Complete your look</p>
              <ul className="mt-3 divide-y divide-black/10 rounded-xl border border-black/10">
                {related.map((item) => (
                  <li key={item.slug} className="flex items-center gap-3 p-3">
                    <Link href={`/product/${item.slug}`} className="h-16 w-14 shrink-0 overflow-hidden bg-white">
                      <Image
                        src={item.representative.src}
                        alt=""
                        width={80}
                        height={100}
                        className="h-full w-full object-contain"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/product/${item.slug}`} className="text-sm font-medium">
                        {item.name}
                      </Link>
                      <p className="text-xs text-ink/60">Color: {item.representative.colorName}</p>
                    </div>
                    <Link
                      href={`/product/${item.slug}`}
                      className="shrink-0 rounded-lg bg-ink px-3 py-2 text-xs font-medium text-white"
                    >
                      View
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-8 border-t border-black/10">
            <Accordion
              title="Product Information"
              open={openPanel === "info"}
              onToggle={() => setOpenPanel(openPanel === "info" ? null : "info")}
            >
              <p>
                {chart.intro} {product.name} is offered in {product.sizes.join(", ")}.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-black/10 text-ink/60">
                      <th className="py-2 pr-3 font-medium">Size</th>
                      {chart.columns.map((column) => (
                        <th key={column} className="py-2 pr-3 font-medium">
                          {column}
                        </th>
                      ))}
                      <th className="py-2 font-medium">Fit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chart.rows.map((row) => (
                      <tr key={row.size} className="border-b border-black/5">
                        <td className="py-2 pr-3">{row.size}</td>
                        {row.measurements.map((measurement) => (
                          <td key={measurement.label} className="py-2 pr-3">
                            {measurement.range}
                          </td>
                        ))}
                        <td className="py-2">{row.fit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-ink/60">{chart.note}</p>
            </Accordion>
            <Accordion
              title="Material and Care"
              open={openPanel === "care"}
              onToggle={() => setOpenPanel(openPanel === "care" ? null : "care")}
            >
              <p>
                Wash cold, hang to dry, and skip the high heat. The garment label has the exact care for this piece.
              </p>
            </Accordion>
            <Accordion
              title="Shipping & Returns"
              open={openPanel === "ship"}
              onToggle={() => setOpenPanel(openPanel === "ship" ? null : "ship")}
            >
              <p>
                Free standard courier delivery across South Africa over R1,000. Returns and exchanges are outlined in
                our policies.
              </p>
              <Link href="/policies#returns" className="mt-2 inline-block underline underline-offset-4">
                Read returns
              </Link>
            </Accordion>
          </div>
        </div>
      </div>

      <section className="mx-auto grid max-w-[1440px] gap-4 px-4 py-10 sm:px-8 lg:grid-cols-2">
        <div className="rounded-3xl bg-ink p-8 text-bone sm:p-12">
          <h2 className="max-w-md font-serif text-4xl leading-tight text-white">
            OBT is not clothing. It is a calling.
          </h2>
          <p className="mt-5 max-w-md text-sm leading-6 text-bone/80">
            One Body Temple creates premium apparel for people who believe the body is a gift: not to be neglected,
            not to be worshipped, but to be stewarded.
          </p>
        </div>
        <div className="flex items-center justify-center bg-white">
          <Image
            src={product.representative.src}
            alt=""
            width={product.representative.width}
            height={product.representative.height}
            className="max-h-[28rem] w-auto object-contain"
          />
        </div>
      </section>

      {reviews.length > 0 ? (
        <section className="mx-auto max-w-[1440px] border-t border-black/10 px-4 py-12 sm:px-8">
          <h2 className="font-serif text-3xl tracking-tight">Verified reviews</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((rev) => (
              <article key={rev._id} className="rounded-3xl bg-bone/65 p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex gap-0.5 text-ember" aria-label={`${rev.rating} out of 5`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <span key={i} className={i < rev.rating ? "opacity-100" : "opacity-25"}>
                        ★
                      </span>
                    ))}
                  </span>
                  <span className="tabular-nums text-xs text-ink/50">{formatShortDate(rev.createdAt)}</span>
                </div>
                <h3 className="mt-3 font-medium text-ink">{rev.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-ink/75">{rev.body}</p>
                <p className="mt-3 text-xs font-medium uppercase tracking-[0.12em] text-ink/50">
                  {rev.authorName}
                </p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {more.length > 0 ? (
        <section className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-8">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="font-serif text-4xl tracking-tight">More {product.category.toLowerCase()}</h2>
            <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="text-sm underline underline-offset-4">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
            {more.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function TeeStack({ srcs }: { srcs: string[] }) {
  const size = srcs.length >= 5 ? "h-12 w-6" : srcs.length >= 3 ? "h-14 w-8" : "h-14 w-11";
  return (
    <span className="flex shrink-0 items-end" aria-hidden>
      {srcs.map((src, stackIndex) => (
        <img key={`${src}-${stackIndex}`} src={src} alt="" className={`${size} object-contain`} />
      ))}
    </span>
  );
}

function Accordion({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-black/10">
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between py-4 text-left text-sm">
        {title}
        <span aria-hidden className="text-ink/50">
          {open ? "–" : "+"}
        </span>
      </button>
      {open ? <div className="pb-4 text-sm leading-6 text-ink/75">{children}</div> : null}
    </div>
  );
}
