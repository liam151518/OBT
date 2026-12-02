"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Product } from "@/data/products";
import { formatMajor } from "@/lib/format";

export function SwatchProductCard({ product }: { product: Product }) {
  const [selectedColor, setSelectedColor] = useState(product.representative.colorName);

  const activeVariant =
    product.variants.find((v) => v.colorName === selectedColor) ?? product.variants[0];
  const images = (activeVariant?.images ?? []).filter(Boolean);
  const primary = images[0] || activeVariant?.src || product.representative.src;
  const secondary = images[1] || null;

  return (
    <article className="group flex flex-col">
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-[4/5] overflow-hidden rounded-xl border border-black/[0.07] bg-white p-3"
      >
        {product.packEligible ? (
          <span className="absolute left-3 top-3 z-10 rounded-md bg-bone px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink">
            Pack save 20%
          </span>
        ) : null}
        <Image
          src={primary}
          alt={`${product.name} in ${selectedColor}`}
          fill
          sizes="(min-width: 1024px) 25vw, 50vw"
          className={`object-contain p-3 transition duration-500 ${
            secondary ? "group-hover:opacity-0" : "group-hover:scale-[1.02]"
          }`}
        />
        {secondary ? (
          <Image
            src={secondary}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="object-contain p-3 opacity-0 transition duration-500 group-hover:opacity-100"
          />
        ) : null}
      </Link>

      {/* Interactive colour swatch radios (matching Day-1 product-recommendations-swatches) */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={`${product.name} colours`}>
        {product.variants.slice(0, 6).map((variant) => {
          const isSelected = variant.colorName === selectedColor;
          return (
            <button
              key={variant.colorName}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={variant.colorName}
              title={variant.colorName}
              onClick={() => setSelectedColor(variant.colorName)}
              className={`h-4 w-4 rounded-full transition ${
                isSelected
                  ? "ring-2 ring-ink ring-offset-2 ring-offset-white"
                  : "ring-1 ring-black/15 hover:ring-black/40"
              }`}
              style={{ backgroundColor: variant.accent }}
            />
          );
        })}
      </div>

      <Link href={`/product/${product.slug}`} className="mt-2 block">
        <h3 className="text-[15px] font-semibold tracking-tight text-ink group-hover:underline">
          {product.name}
        </h3>
        <p className="mt-0.5 text-xs text-ink/55">{selectedColor}</p>
        <p className="mt-1 text-sm font-semibold tabular-nums text-ink">
          {formatMajor(product.price)}
        </p>
      </Link>
    </article>
  );
}
