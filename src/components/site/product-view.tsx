"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/data/products";
import { getAllProducts } from "@/data/products";
import { sizeChartFor } from "@/data/sizing";
import { trackShopEvent } from "@/lib/analytics-client";
import { addCartLine, openBagDrawer } from "@/lib/cart-store";
import { formatCents, formatMajor } from "@/lib/format";
import { FOUNDER_NOTE, FOUNDER_RATE, PACK_TIERS, packRate, type PackSize } from "@/lib/order-summary";
import { productImages } from "@/components/site/product-card";
import { ProductGallery } from "@/components/site/product-gallery";
import { ProductReviews, SquareStars, type InternalReview } from "@/components/site/product-reviews";
import { SwatchProductCard } from "@/components/site/swatch-product-card";

const PRODUCT_COPY: Record<string, string> = {
  "washed-cotton":
    "Heavyweight washed cotton with a lived-in hand and structured collar. Built to hold its line through training and everyday wear.",
  "solid-color-t-shirt":
    "Clean athletic drape in breathable combed cotton. Cut to move through the shoulders without clinging at the waist.",
  "runner-cap":
    "Low-profile five-panel runner cap with breathable panelling and the connected One Body Temple mark.",
};

type GalleryTile = {
  key: string;
  src: string;
  label?: string;
  cropClass?: string;
  rawIndex: number;
};

export function ProductView({
  product,
  reviews = [],
  allReviews = [],
}: {
  product: Product;
  reviews?: InternalReview[];
  allReviews?: InternalReview[];
}) {
  const [color, setColor] = useState(product.representative.colorName);
  const [size, setSize] = useState<string | null>(
    product.sizes.length === 1 ? product.sizes[0] : null,
  );
  const [packSize, setPackSize] = useState<PackSize>(1);
  const [founderPack, setFounderPack] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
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

  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") setLightboxIndex((i) => (i === null ? null : (i + 1) % images.length));
      if (e.key === "ArrowLeft")
        setLightboxIndex((i) => (i === null ? null : (i - 1 + images.length) % images.length));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const variant = product.variants.find((item) => item.colorName === color) ?? product.variants[0];
  const founderAvailable = product.packEligible && product.category !== "Socks";
  const useFounder = founderAvailable && founderPack;

  const images = useMemo(() => {
    if (useFounder) {
      const allFounderImgs = product.variants
        .map((v) => v.images[0] || v.src)
        .filter((s): s is string => Boolean(s));
      if (allFounderImgs.length > 0) return allFounderImgs;
    }
    const list = (variant?.images ?? []).filter(Boolean);
    return list.length > 0 ? list : productImages(product);
  }, [variant, product, useFounder]);

  // Build Day-1's 2-column vertical desktop gallery tiles (minimum 4 tiles on desktop so sticky right rail glides cleanly)
  const desktopTiles = useMemo<GalleryTile[]>(() => {
    const base: GalleryTile[] = images.map((src, idx) => ({
      key: `${src}-${idx}`,
      src,
      rawIndex: idx,
      label:
        idx === 0
          ? useFounder
            ? `Founder's Pack · ${product.variants.length} colourways`
            : product.category === "Socks"
              ? "Ribbed crew · One size"
              : product.category === "Caps"
                ? "Adjustable five-panel fit"
                : "Unisex athletic cut · True to size"
          : undefined,
    }));

    if (base.length === 2 && !useFounder) {
      base.push(
        {
          key: `${images[0]}-detail-collar`,
          src: images[0],
          rawIndex: 0,
          cropClass: "scale-[1.42] object-top",
          label: "Collar & shoulder detail",
        },
        {
          key: `${images[1]}-detail-drape`,
          src: images[1],
          rawIndex: 1,
          cropClass: "scale-[1.35] object-center",
          label: "Back drape & weight",
        },
      );
    }
    return base;
  }, [images, useFounder, product.variants.length, product.sizes.length]);

  const chart = sizeChartFor(product.category, product.sizes);
  const allCatalog = getAllProducts();
  const companions = allCatalog.filter((item) => item.slug !== product.slug);

  const founderColors = product.variants.map((item) => ({
    name: item.colorName,
    src: item.images[0] || item.src || product.representative.src,
  }));

  const chosenPack = product.packEligible && !useFounder ? packSize : 1;
  const pieces = useFounder ? founderColors.length : chosenPack;
  const rate = product.packEligible ? (useFounder ? FOUNDER_RATE : packRate(chosenPack)) : 1;
  const unitCents = Math.round(product.price * 100);
  const shelfCents = unitCents * pieces;
  const payCents = Math.round(shelfCents * rate);
  const chosenTier = PACK_TIERS.find((tier) => tier.size === chosenPack) ?? PACK_TIERS[0];
  const frontImage = variant?.images[0] || variant?.src || product.representative.src;
  const offer = size ? variant?.sellable?.[size] : undefined;
  const canBuy = !size
    ? false
    : useFounder
      ? product.founderSellable?.[size] !== false
      : !offer
        ? true
        : chosenPack === 5
          ? offer.pack5
          : chosenPack === 3
            ? offer.pack3
            : offer.single;

  const reviewPool = reviews.length > 0 ? reviews : allReviews;
  const avgRating =
    reviewPool.length > 0
      ? reviewPool.reduce((acc, r) => acc + r.rating, 0) / reviewPool.length
      : 0;

  function onAdd() {
    if (!size || !canBuy) return;
    addCartLine({
      slug: product.slug,
      name: product.name,
      color: useFounder ? product.variants.map((item) => item.colorName).join(", ") : color,
      size,
      qty: 1,
      packSize: useFounder ? product.variants.length : product.packEligible ? packSize : 1,
      packEligible: product.packEligible,
      founderPack: useFounder,
      founderColors: useFounder ? product.variants.map((item) => item.colorName) : undefined,
      unitShelfCents: Math.round(product.price * 100),
      unitCostCents: Math.round(product.cost * 100),
      image: frontImage,
    });
    setStatus("added");
    openBagDrawer();
  }

  const addLabel =
    status === "added"
      ? "Added to bag"
      : !size
        ? "Select a size"
        : !canBuy
          ? "Sold out"
          : useFounder
          ? `Add Founder's Pack · ${formatCents(payCents)}`
          : product.packEligible && chosenPack > 1
            ? `Add ${chosenTier.label} · ${formatCents(payCents)}`
            : `Add to bag · ${formatCents(payCents)}`;

  return (
    <main className="bg-white text-ink">
      {/* =================================================================== */}
      {/* SECTION 1 — Main Split Product Grid (59.5% 2-col Gallery / 40.5% Sticky Buy Box) */}
      {/* =================================================================== */}
      <section className="mx-auto max-w-[1380px] px-4 pb-12 pt-4 sm:px-8 lg:pt-6">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.48fr)_minmax(360px,1fr)] lg:gap-9">
          {/* Mobile Carousel (<lg) */}
          <div className="lg:hidden">
            <ProductGallery
              key={`${color}-${useFounder ? "founder" : "std"}`}
              images={images}
              alt={`${product.name} in ${color}`}
              index={imageIndex}
              onIndex={(nextIdx) => {
                setImageIndex(nextIdx);
                trackShopEvent("gallery_navigated", { slug: product.slug, photoIndex: nextIdx, color });
              }}
            />
          </div>

          {/* Desktop 2-Column Editorial Grid (lg+) */}
          <div className="hidden grid-cols-2 gap-3 lg:grid">
            {desktopTiles.map((tile, idx) => (
              <button
                key={tile.key}
                type="button"
                onClick={() => {
                  setLightboxIndex(tile.rawIndex);
                  trackShopEvent("gallery_navigated", {
                    slug: product.slug,
                    photoIndex: tile.rawIndex,
                    color,
                  });
                }}
                className="group relative aspect-[398/468] w-full cursor-zoom-in overflow-hidden rounded-xl border border-black/[0.07] bg-white"
              >
                <Image
                  src={tile.src}
                  alt={idx === 0 ? `${product.name} in ${color}` : ""}
                  fill
                  priority={idx < 2}
                  sizes="(min-width: 1024px) 30vw, 100vw"
                  className={`object-contain p-5 transition duration-500 group-hover:scale-[1.03] ${
                    tile.cropClass ?? ""
                  }`}
                />
                {tile.label ? (
                  <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-black/[0.08] bg-white/95 px-3 py-1 text-[11.5px] font-medium text-ink/80 backdrop-blur-sm">
                    {tile.label}
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          {/* Sticky Right Product Info Sidebar */}
          <div className="lg:sticky lg:top-20 lg:pt-1">
            {/* 1) Review summary anchor bar (Day-1 top-of-buybox rating strip) */}
            <a
              href="#reviews"
              className="inline-flex items-center gap-2.5 text-xs font-medium text-ink/80 transition hover:text-ink"
            >
              {reviewPool.length > 0 ? (
                <>
                  <span className="font-semibold underline underline-offset-4">
                    {avgRating >= 4.5 ? "Excellent" : "Verified"}
                  </span>
                  <SquareStars rating={avgRating} size="sm" />
                  <span className="tabular text-ink/60">
                    ({reviewPool.length} {reviewPool.length === 1 ? "review" : "reviews"})
                  </span>
                </>
              ) : (
                <>
                  <SquareStars rating={0} size="sm" muted />
                  <span className="underline underline-offset-4">Verified buyer reviews</span>
                </>
              )}
            </a>

            {/* 2) Product Title + Badge + Price */}
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-ink sm:text-[32px]">
                {product.name}
              </h1>
              <span className="rounded-md bg-bone px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                {product.packEligible ? "Bundle eligible" : "Core piece"}
              </span>
            </div>

            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="text-xl font-semibold tabular-nums text-ink">
                {formatCents(payCents)}
              </span>
              {rate < 1 ? (
                <>
                  <span className="text-sm tabular-nums text-ink/40 line-through">
                    {formatCents(shelfCents)}
                  </span>
                  <span className="rounded-md bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">
                    Save {formatCents(shelfCents - payCents)}
                  </span>
                </>
              ) : null}
            </div>

            {/* 3) Concise Purpose Copy */}
            <p className="mt-3.5 text-[14.5px] leading-6 text-ink/75">
              {PRODUCT_COPY[product.slug] ??
                `${product.name} is cut to move with the body, not against it. Made for people who train with intention.`}
            </p>

            {/* 4) Day-1 Style 3-Row Status & Fulfilment Checklist */}
            <ul className="mt-5 space-y-2 border-y border-black/[0.08] py-3.5 text-[13px] text-ink/80">
              <li className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
                  <span className={`h-2 w-2 rounded-full ${canBuy || !size ? "bg-[#15803D]" : "bg-ink/35"}`} />
                </span>
                <span>
                  {size && !canBuy ? "Sold out" : "In stock"} · Dispatched across South Africa
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <svg
                  viewBox="0 0 16 16"
                  className="h-4 w-4 shrink-0 text-ink/70"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden
                >
                  <path
                    d="M8 2 3.2 4v3.8c0 3.2 2 5.4 4.8 6.4 2.8-1 4.8-3.2 4.8-6.4V4L8 2Z"
                    strokeLinejoin="round"
                  />
                  <path d="m6 8 1.4 1.4 2.8-2.9" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>14-day unworn returns & size exchanges</span>
              </li>
              <li className="flex items-center gap-2.5">
                <svg
                  viewBox="0 0 16 16"
                  className="h-4 w-4 shrink-0 text-ink/70"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden
                >
                  <rect x="1.5" y="4" width="9" height="7" rx="1" />
                  <path d="M10.5 6.5h2.3l1.7 2.3V11h-4V6.5Z" strokeLinejoin="round" />
                  <circle cx="4.5" cy="12" r="1.2" />
                  <circle cx="12.2" cy="12" r="1.2" />
                </svg>
                <span>Free standard courier on orders over R1,000</span>
              </li>
            </ul>

            {/* 5) Colour Thumbnail Selector */}
            <div className="mt-5">
              <p className="text-[13px] font-medium text-ink">
                Color:{" "}
                <span className="text-ink/65">
                  {useFounder ? `All ${product.variants.length} colours` : color}
                </span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((item) => {
                  const thumb = item.images[0] || item.src;
                  const selected = !useFounder && item.colorName === color;
                  return (
                    <button
                      key={item.colorName}
                      type="button"
                      title={item.colorName}
                      onClick={() => {
                        setFounderPack(false);
                        setColor(item.colorName);
                        setImageIndex(0);
                        setStatus("idle");
                        trackShopEvent("variant_selected", {
                          slug: product.slug,
                          color: item.colorName,
                        });
                      }}
                      className={`h-16 w-14 overflow-hidden rounded-lg bg-white p-1 transition ${
                        selected
                          ? "ring-2 ring-ink"
                          : "ring-1 ring-black/12 hover:ring-black/35"
                      }`}
                    >
                      {thumb ? (
                        <Image
                          src={thumb}
                          alt={item.colorName}
                          width={80}
                          height={100}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span
                          className="block h-full w-full rounded"
                          style={{ background: item.accent }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6) Size Selector + Size Guide Modal Trigger */}
            <div className="mt-5">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-ink">
                  Size: <span className="text-ink/65">{size ?? "Choose size"}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="text-xs font-medium text-ink/70 underline underline-offset-4 hover:text-ink"
                >
                  Size guide
                </button>
              </div>
              <div className="mt-2 grid grid-cols-5 gap-2">
                {product.sizes.map((item) => {
                  const active = size === item;
                  const sizeOffer = variant?.sellable?.[item];
                  const soldOut = sizeOffer ? !sizeOffer.single : false;
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={soldOut}
                      onClick={() => {
                        setSize(item);
                        setStatus("idle");
                      }}
                      className={`h-11 rounded-lg border text-sm font-medium transition ${
                        soldOut
                          ? "cursor-not-allowed border-black/10 bg-[#F8F7F4] text-ink/35 line-through"
                          : active
                            ? "border-ink bg-ink text-white shadow-[0_2px_8px_rgba(14,14,14,0.14)]"
                            : "border-black/15 bg-white text-ink hover:border-ink"
                      } ${product.sizes.length === 1 ? "col-span-2" : ""}`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 7) Bundle / Pack Selector (on pack-eligible tees) */}
            {product.packEligible ? (
              <div className="mt-5">
                <p className="text-[13px] font-medium text-ink">Choose your bundle</p>
                <div className="mt-2 grid gap-2">
                  {PACK_TIERS.map((tier) => {
                    const selected = packSize === tier.size && !useFounder;
                    const shelf = unitCents * tier.size;
                    const pay = Math.round(shelf * tier.rate);
                    const each = Math.round(pay / tier.size);
                    const save = shelf - pay;
                    const unitWord = product.category === "Socks" ? "pair" : "tee";
                    return (
                      <button
                        key={tier.size}
                        type="button"
                        disabled={
                          Boolean(size) &&
                          Boolean(offer) &&
                          ((tier.size === 3 && !offer?.pack3) || (tier.size === 5 && !offer?.pack5))
                        }
                        onClick={() => {
                          setFounderPack(false);
                          setPackSize(tier.size);
                          setStatus("idle");
                          trackShopEvent("pack_selected", {
                            slug: product.slug,
                            packSize: tier.size,
                          });
                        }}
                        aria-pressed={selected}
                        className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                          selected
                            ? "border-ink bg-bone/75 ring-1 ring-ink"
                            : "border-black/12 bg-white hover:border-black/30"
                        }`}
                      >
                        <TeeStack srcs={Array.from({ length: tier.size }, () => frontImage)} />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="whitespace-nowrap text-sm font-semibold text-ink">
                              {tier.label}
                            </span>
                            {tier.badge ? (
                              <span className="rounded-md bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                                {tier.badge}
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-0.5 block text-xs text-ink/60">
                            {tier.size === 5
                              ? `5 ${unitWord}s · 1 ${unitWord} free · earns R150 credit`
                              : tier.size === 3
                                ? `3 ${unitWord}s · unlocks free standard delivery`
                                : "Single piece"}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-sm font-semibold tabular-nums text-ink">
                            {formatCents(each)} / {unitWord}
                          </span>
                          <span className="block text-xs tabular-nums text-ink/60">
                            {formatCents(pay)}
                            {save > 0 ? (
                              <span className="ml-1.5 text-ink/40 line-through">
                                {formatCents(shelf)}
                              </span>
                            ) : null}
                          </span>
                        </span>
                      </button>
                    );
                  })}

                  {founderAvailable ? (
                  <button
                    type="button"
                    disabled={size !== null && product.founderSellable?.[size] === false}
                    onClick={() => {
                      setFounderPack(true);
                      setStatus("idle");
                    }}
                    aria-pressed={useFounder}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                      useFounder
                        ? "border-ink bg-bone/75 ring-1 ring-ink"
                        : "border-black/12 bg-white hover:border-black/30"
                    }`}
                  >
                    <TeeStack srcs={founderColors.map((item) => item.src)} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="whitespace-nowrap text-sm font-semibold text-ink">
                          Founder&apos;s Pack
                        </span>
                        <span className="rounded-md bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                          Numbered
                        </span>
                      </span>
                      <span className="mt-0.5 block text-xs text-ink/60">
                        One of each colour · Written note & certificate
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-semibold tabular-nums text-ink">
                        {formatCents(
                          Math.round(
                            (unitCents * founderColors.length * FOUNDER_RATE) /
                              founderColors.length,
                          ),
                        )}{" "}
                        / tee
                      </span>
                      <span className="block text-xs tabular-nums text-ink/60">
                        {formatCents(Math.round(unitCents * founderColors.length * FOUNDER_RATE))}
                        <span className="ml-1.5 text-ink/40 line-through">
                          {formatCents(unitCents * founderColors.length)}
                        </span>
                      </span>
                    </span>
                  </button>
                  ) : null}
                </div>

                {useFounder ? (
                  <p className="mt-2.5 rounded-xl bg-bone/70 px-3.5 py-2.5 text-xs leading-5 text-ink/75">
                    {FOUNDER_NOTE} The number is assigned when the order is placed.
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* 8) Primary Add to Bag CTA */}
            <button
              type="button"
              onClick={onAdd}
              disabled={!size || !canBuy}
              className="mt-6 flex h-13 w-full items-center justify-center rounded-xl bg-ink text-[15px] font-semibold text-white shadow-[0_6px_18px_rgba(14,14,14,0.14)] transition hover:bg-black active:translate-y-px disabled:cursor-not-allowed disabled:bg-ink/25 disabled:shadow-none"
            >
              {addLabel}
            </button>

            {/* 9) Inline "Complete your look" Quick-Add Cards (exact Day-1 buybox upsell) */}
            {companions.length > 0 ? (
              <div className="mt-7">
                <p className="text-[13px] font-semibold text-ink">Complete your look</p>
                <div className="mt-2.5 divide-y divide-black/[0.08] rounded-xl border border-black/10 bg-[#FAFAF8]">
                  {companions.map((comp) => (
                    <CompanionQuickAdd key={comp.slug} item={comp} />
                  ))}
                </div>
              </div>
            ) : null}

            {/* 10) Flush Horizontal-Rule Accordions */}
            <div className="mt-7 border-t border-black/10">
              <Accordion
                title="Product Information"
                open={openPanel === "info"}
                onToggle={() => setOpenPanel(openPanel === "info" ? null : "info")}
              >
                <p>
                  {chart.intro} {product.name} is offered in {product.sizes.join(", ")}.
                </p>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-black/10 text-ink/60">
                        <th className="py-2 pr-3 font-semibold">Size</th>
                        {chart.columns.map((column) => (
                          <th key={column} className="py-2 pr-3 font-semibold">
                            {column}
                          </th>
                        ))}
                        <th className="py-2 font-semibold">Fit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {chart.rows.map((row) => (
                        <tr key={row.size} className="border-b border-black/5">
                          <td className="py-2 pr-3 font-medium text-ink">{row.size}</td>
                          {row.measurements.map((m) => (
                            <td key={m.label} className="tabular py-2 pr-3">
                              {m.range}
                            </td>
                          ))}
                          <td className="py-2">{row.fit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2.5 text-xs text-ink/60">{chart.note}</p>
              </Accordion>

              <Accordion
                title="Material and Care"
                open={openPanel === "care"}
                onToggle={() => setOpenPanel(openPanel === "care" ? null : "care")}
              >
                <ul className="list-disc space-y-1 pl-4">
                  <li>
                    {product.category === "Caps"
                      ? "Structured breathable athletic twill with curved brim and adjustable closure."
                      : product.category === "Socks"
                        ? "Ribbed cotton crew with a reinforced heel and toe, and the OBT mark on the ankle."
                        : "Heavyweight combed cotton built for breathability, structure, and longevity."}
                  </li>
                  <li>Wash cold inside-out with like colours.</li>
                  <li>Hang dry in shade and skip high-heat tumble drying.</li>
                </ul>
              </Accordion>

              <Accordion
                title="Shipping & Returns"
                open={openPanel === "ship"}
                onToggle={() => setOpenPanel(openPanel === "ship" ? null : "ship")}
              >
                <p>
                  Standard courier across South Africa is R99 and free on orders over R1,000. Insured courier and
                  personal Founder delivery are available at checkout.
                </p>
                <Link
                  href="/policies#returns"
                  className="mt-2 inline-block font-medium text-ink underline underline-offset-4"
                >
                  Read full returns policy
                </Link>
              </Accordion>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 2 — Two-Row Alternating Brand Mindset Split Grid (Day-1 dlm) */}
      {/* =================================================================== */}
      <section className="mx-auto max-w-[1380px] space-y-3.5 px-4 py-8 sm:px-8">
        {/* Row 1: 40% Ink Philosophy Card + 60% Brand Motion Card with + Feature Pills */}
        <div className="grid gap-3.5 lg:grid-cols-[0.4fr_0.6fr]">
          <div className="flex flex-col justify-between rounded-2xl bg-ink p-8 text-white sm:p-11">
            <h2 className="font-serif text-3xl leading-tight tracking-tight sm:text-[36px]">
              OBT is not clothing. It is a calling.
            </h2>
            <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-white/80">
              <p>
                Your body is a gift entrusted to you. What you do with it is your answer to the giver.
              </p>
              <p>
                One Body Temple creates premium apparel for people who believe the body is not to be neglected and not
                to be worshipped, but to be stewarded.
              </p>
              <p>
                Every cut, every seam, and every weight of cotton serves a purpose. No distractions, just clean
                silhouettes built to move with you.
              </p>
            </div>
          </div>

          <div className="relative min-h-[380px] overflow-hidden rounded-2xl bg-[#121212] sm:min-h-[480px]">
            <video
              src="/hero/placeholder-pin.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="absolute inset-0 h-full w-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 sm:bottom-8 sm:left-8">
              <p className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                Built With Purpose
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  "Heavyweight combed fabric",
                  "Precise fit. Full freedom of movement.",
                  "Designed for training, not for show.",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md ring-1 ring-white/15"
                  >
                    <span>+</span>
                    <span>{tag}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: 60% Multi-Colourway Studio Card + 40% Stewardship & Discipline Card */}
        <div className="grid gap-3.5 lg:grid-cols-[0.6fr_0.4fr]">
          <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl border border-black/[0.08] bg-[#F5F2EB] p-6 sm:min-h-[480px] sm:p-10">
            <div className="my-auto flex items-center justify-center gap-2 sm:gap-6">
              {product.variants.slice(0, 3).map((v, idx) => (
                <div
                  key={v.colorName}
                  className={`relative h-56 w-44 rounded-xl border border-black/[0.06] bg-white p-3 shadow-sm sm:h-72 sm:w-52 ${
                    idx === 1 ? "-translate-y-2" : ""
                  }`}
                >
                  <Image
                    src={v.images[0] || v.src || product.representative.src}
                    alt={v.colorName}
                    fill
                    sizes="220px"
                    className="object-contain p-3"
                  />
                </div>
              ))}
            </div>

            <div>
              <p className="text-lg font-semibold tracking-tight text-ink sm:text-xl">
                One Body. One Calling.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {["Foundation", "Stewardship", "Discipline", "Excellence"].map((pillar) => (
                  <span
                    key={pillar}
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
                  >
                    <span>+</span>
                    <span>{pillar}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-ink p-8 text-white sm:p-11">
            <h2 className="font-serif text-3xl leading-tight tracking-tight sm:text-[36px]">
              Stewardship. Discipline. Purpose.
            </h2>
            <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-white/80">
              <p>
                To ignite a generation that refuses to waste what they were given, a generation that trains with
                intention and carries themselves with purpose.
              </p>
              <p>
                Discipline is the willingness to be your own demanding standard. Excellence is the refusal to put in
                less than you have.
              </p>
              <p className="font-medium text-white">
                Your body is a temple. Honor it through how you live.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 3 — Internal Verified Reviews (Day-1 / Trustbox Structure)  */}
      {/* =================================================================== */}
      <div className="mt-6">
        <ProductReviews
          productName={product.name}
          productReviews={reviews}
          allReviews={allReviews}
        />
      </div>

      {/* =================================================================== */}
      {/* SECTION 4 — Discover the Collection (Interactive Colour Swatches)    */}
      {/* =================================================================== */}
      <section className="mx-auto max-w-[1380px] px-4 py-14 sm:px-8 sm:py-16">
        <div className="mb-7 flex items-end justify-between gap-4">
          <h2 className="font-serif text-3xl tracking-tight sm:text-4xl">Complete the uniform</h2>
          <Link
            href="/shop"
            className="text-sm font-medium text-ink underline underline-offset-4 hover:text-ink/70"
          >
            View all
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3">
          {allCatalog.map((item) => (
            <SwatchProductCard key={item.slug} product={item} />
          ))}
        </div>
      </section>

      {/* =================================================================== */}
      {/* Size Guide Modal                                                    */}
      {/* =================================================================== */}
      {sizeGuideOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-black/10 bg-white p-6 text-ink shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Size guide"
          >
            <div className="flex items-center justify-between border-b border-black/10 pb-4">
              <h2 className="font-serif text-2xl tracking-tight">{product.name} · Size guide</h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink/60 hover:bg-bone hover:text-ink"
              >
                Close
              </button>
            </div>
            <p className="mt-4 text-sm text-ink/75">{chart.intro}</p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-black/10 text-xs text-ink/60">
                    <th className="py-2 pr-3 font-semibold">Size</th>
                    {chart.columns.map((c) => (
                      <th key={c} className="py-2 pr-3 font-semibold">
                        {c}
                      </th>
                    ))}
                    <th className="py-2 font-semibold">Fit</th>
                  </tr>
                </thead>
                <tbody>
                  {chart.rows.map((row) => (
                    <tr key={row.size} className="border-b border-black/5">
                      <td className="py-2.5 pr-3 font-semibold">{row.size}</td>
                      {row.measurements.map((m) => (
                        <td key={m.label} className="tabular py-2.5 pr-3">
                          {m.range}
                        </td>
                      ))}
                      <td className="py-2.5">{row.fit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs text-ink/60">{chart.note}</p>
          </div>
        </div>
      ) : null}

      {/* =================================================================== */}
      {/* Full-Screen Desktop Gallery Lightbox                                */}
      {/* =================================================================== */}
      {lightboxIndex !== null && images[lightboxIndex] ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-white/95 p-6 backdrop-blur-md"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute right-6 top-6 rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-semibold text-ink shadow-sm"
          >
            Close ✕
          </button>
          {images.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex - 1 + images.length) % images.length);
                }}
                className="absolute left-6 grid h-11 w-11 place-items-center rounded-full border border-black/15 bg-white text-lg text-ink shadow-sm"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % images.length);
                }}
                className="absolute right-6 grid h-11 w-11 place-items-center rounded-full border border-black/15 bg-white text-lg text-ink shadow-sm"
              >
                ›
              </button>
            </>
          ) : null}
          <div className="relative h-[82vh] w-[min(90vw,780px)]" onClick={(e) => e.stopPropagation()}>
            <Image
              src={images[lightboxIndex]}
              alt={product.name}
              fill
              sizes="800px"
              className="object-contain"
            />
          </div>
        </div>
      ) : null}
    </main>
  );
}

function CompanionQuickAdd({ item }: { item: Product }) {
  const [compSize, setCompSize] = useState(item.sizes[0] ?? "M");
  const [added, setAdded] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-3 p-3">
      <Link
        href={`/product/${item.slug}`}
        className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-black/[0.08] bg-white p-1"
      >
        <Image
          src={item.representative.src}
          alt={item.name}
          width={80}
          height={100}
          className="h-full w-full object-contain"
        />
      </Link>

      <div className="min-w-0 flex-1">
        <Link href={`/product/${item.slug}`} className="block truncate text-sm font-semibold text-ink hover:underline">
          {item.name}
        </Link>
        <p className="text-xs text-ink/60">
          {item.representative.colorName} ·{" "}
          <span className="tabular font-medium text-ink">{formatMajor(item.price)}</span>
        </p>
      </div>

      <div className="flex items-center gap-2">
        {item.sizes.length > 1 ? (
          <div className="flex items-center rounded-lg border border-black/15 bg-white px-1 py-0.5">
            {item.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setCompSize(s)}
                className={`rounded px-1.5 py-0.5 text-[11px] font-medium transition ${
                  compSize === s ? "bg-ink text-white" : "text-ink/65 hover:text-ink"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => {
            addCartLine({
              slug: item.slug,
              name: item.name,
              color: item.representative.colorName,
              size: compSize,
              qty: 1,
              packSize: 1,
              packEligible: item.packEligible,
              unitShelfCents: Math.round(item.price * 100),
              unitCostCents: Math.round(item.cost * 100),
              image: item.representative.src,
            });
            setAdded(true);
            openBagDrawer();
            window.setTimeout(() => setAdded(false), 1500);
          }}
          className="h-8 shrink-0 rounded-lg bg-ink px-3 text-xs font-semibold text-white transition hover:bg-black"
        >
          {added ? "Added" : "Add"}
        </button>
      </div>
    </div>
  );
}

function TeeStack({ srcs }: { srcs: string[] }) {
  const size = srcs.length >= 5 ? "h-11 w-5" : srcs.length >= 3 ? "h-12 w-7" : "h-12 w-10";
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
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between py-4 text-left text-[14px] font-semibold text-ink"
      >
        <span>{title}</span>
        <span aria-hidden className="text-base font-normal text-ink/60">
          {open ? "–" : "+"}
        </span>
      </button>
      {open ? <div className="pb-4 text-[13.5px] leading-6 text-ink/75">{children}</div> : null}
    </div>
  );
}
