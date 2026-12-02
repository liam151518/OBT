"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BuyingHeader } from "@/components/buying/buying-chrome";
import { ProductCard } from "@/components/site/product-card";
import { getAllProducts } from "@/data/products";
import { clearCart, removeCartLine, setCartPack, setCartQty, useCartLines } from "@/lib/cart-store";
import { formatCents } from "@/lib/format";
import { PACK_TIERS, orderSummary, pieceCount } from "@/lib/order-summary";

export default function CartPage() {
  const lines = useCartLines();
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState(0);
  const [kind, setKind] = useState<"affiliate" | "broadcast" | null>(null);
  const [keep, setKeep] = useState(false);
  const [notice, setNotice] = useState("");
  const summary = orderSummary({
    lines,
    codePercent: percent,
    codeKind: kind,
    keepOfferActive: keep && percent === 0,
    deliveryMethod: null,
  });
  const count = pieceCount(lines);

  useEffect(() => {
    const saved = window.sessionStorage.getItem("obt.promo");
    if (!saved) return;
    const promo = JSON.parse(saved) as { code?: string; percent?: number; kind?: "affiliate" | "broadcast" };
    setCode(promo.code ?? "");
    setPercent(promo.percent ?? 0);
    setKind(promo.kind ?? null);
  }, []);

  async function applyCode() {
    const trimmed = code.trim();
    if (!trimmed) return;
    const response = await fetch(`/api/codes?code=${encodeURIComponent(trimmed)}`);
    const data = (await response.json()) as { percent?: number; kind?: "affiliate" | "broadcast" };
    const nextPercent = data.percent ?? 0;
    if (!nextPercent) {
      setPercent(0);
      setKind(null);
      setNotice("That code is not active.");
      window.sessionStorage.removeItem("obt.promo");
      return;
    }
    setNotice("");
    setPercent(nextPercent);
    setKind(data.kind ?? null);
    setCode(trimmed);
    window.sessionStorage.setItem("obt.promo", JSON.stringify({ code: trimmed, percent: nextPercent, kind: data.kind ?? null }));
  }

  function clearCode() {
    setCode("");
    setPercent(0);
    setKind(null);
    setNotice("");
    window.sessionStorage.removeItem("obt.promo");
  }

  async function onRemove(id: string) {
    const remaining = lines.filter((line) => line.id !== id);
    removeCartLine(id);
    if (remaining.length === 0) {
      setKeep(false);
      await fetch("/api/keep-offer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "clear" }),
      });
      return;
    }
    const response = await fetch("/api/keep-offer", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "offer" }),
    });
    const data = (await response.json()) as { active?: boolean };
    setKeep(Boolean(data.active));
  }

  return (
    <>
      <BuyingHeader step="bag" count={count} />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8 sm:py-14">
        {lines.length === 0 ? (
          <div>
            <h1 className="font-serif text-5xl tracking-tight sm:text-6xl">Your bag is empty.</h1>
            <p className="mt-4 max-w-md text-base leading-7 text-ink/70">
              The pieces are still on the shop. Start with one, then come back here.
            </p>
            <Link href="/shop" className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-6 text-sm font-medium text-white">
              Explore the collection
            </Link>
            <div className="mt-14 border-t border-black/10 pt-10">
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3">
                {getAllProducts().map((product) => (
                  <ProductCard key={product.slug} product={product} />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid items-start gap-12 lg:grid-cols-[1.35fr_0.85fr]">
            <section>
              <h1 className="font-serif text-5xl tracking-tight sm:text-6xl">Bag</h1>
              {keep && percent === 0 ? (
                <p className="mt-6 border-l border-ember bg-bone px-4 py-3 text-sm leading-6">
                  5% to keep this order. It lasts two hours, and it steps aside if you use a code.
                </p>
              ) : null}
              <ul className="mt-8">
                {summary.lines.map((line) => {
                  const units = line.qty * line.packSize;
                  const shelf = line.unitShelfCents * units;
                  return (
                    <li key={line.id} className="grid grid-cols-[5.5rem_1fr] gap-4 border-t border-black/10 py-6 sm:grid-cols-[7.5rem_1fr]">
                      <Link href={`/product/${line.slug}`} className="block aspect-[4/5] bg-white">
                        {line.image ? <img src={line.image} alt="" className="h-full w-full object-contain" /> : null}
                      </Link>
                      <div className="min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <Link href={`/product/${line.slug}`} className="font-medium">
                              {line.name}
                            </Link>
                            <p className="mt-1 text-sm text-ink/60">
                              {line.color} · {line.size}
                            </p>
                            {units > 1 ? (
                              <p className="mt-1 text-sm tabular-nums text-ink/50">
                                {formatCents(Math.round(line.lineTotalCents / units))} each
                              </p>
                            ) : null}
                            {shelf > line.lineTotalCents ? (
                              <p className="mt-1 text-sm tabular-nums text-ember">Saved {formatCents(shelf - line.lineTotalCents)}</p>
                            ) : null}
                          </div>
                          <div className="text-right">
                            <p className="tabular-nums">{formatCents(line.lineTotalCents)}</p>
                            {shelf > line.lineTotalCents ? (
                              <p className="text-sm tabular-nums text-ink/40 line-through">{formatCents(shelf)}</p>
                            ) : null}
                          </div>
                        </div>
                        {line.founderPack ? (
                          <p className="mt-3 text-sm text-ink/70">Founder&apos;s Pack · one of each color · note and certificate</p>
                        ) : line.packEligible ? (
                          <div className="mt-4 inline-flex max-w-full flex-wrap rounded-full bg-bone p-1">
                            {PACK_TIERS.map((pack) => (
                              <button
                                key={pack.size}
                                type="button"
                                onClick={() => line.id && setCartPack(line.id, pack.size)}
                                className={`rounded-full px-3 py-1.5 text-sm ${line.packSize === pack.size ? "bg-ink text-white" : "text-ink"}`}
                              >
                                {pack.label}
                                {pack.discountPercent > 0 ? (
                                  <span className={`ml-1 text-[11px] ${line.packSize === pack.size ? "text-white/70" : "text-ember"}`}>
                                    −{pack.discountPercent}%
                                  </span>
                                ) : null}
                              </button>
                            ))}
                          </div>
                        ) : null}
                        <div className="mt-4 flex items-center gap-2">
                          <button type="button" className="grid h-9 w-9 place-items-center rounded-full border border-black/15" onClick={() => line.id && setCartQty(line.id, line.qty - 1)} aria-label="Decrease quantity">
                            −
                          </button>
                          <span className="w-6 text-center text-sm tabular-nums">{line.qty}</span>
                          <button type="button" className="grid h-9 w-9 place-items-center rounded-full border border-black/15" onClick={() => line.id && setCartQty(line.id, line.qty + 1)} aria-label="Increase quantity">
                            +
                          </button>
                          <button type="button" className="ml-auto text-sm text-ink/60 underline underline-offset-4" onClick={() => line.id && onRemove(line.id)}>
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
            <aside className="rounded-3xl bg-bone p-7 sm:p-8 lg:sticky lg:top-8">
              <h2 className="font-serif text-3xl tracking-tight">Order summary</h2>
              <div className="mt-6 space-y-4">
                <Milestone
                  label="Free standard delivery"
                  remaining={summary.freeDeliveryRemainingCents}
                  goal={100_000}
                  done="Standard delivery is free"
                />
                <Milestone
                  label="R150 next-order credit"
                  remaining={summary.creditThresholdRemainingCents}
                  goal={180_000}
                  done="This order earns R150"
                />
              </div>
              {percent > 0 ? (
                <button type="button" onClick={clearCode} className="mt-6 rounded-full bg-white px-3 py-1.5 text-sm">
                  {code} · −{percent}% ×
                </button>
              ) : (
                <div className="mt-6 flex h-12 items-center rounded-full border border-black/10 bg-white pl-4 pr-1">
                  <input
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    aria-label="Code"
                    placeholder="Code"
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink/40"
                  />
                  <button type="button" onClick={applyCode} className="h-10 rounded-full bg-ink px-4 text-sm text-white">
                    Apply
                  </button>
                </div>
              )}
              {notice ? <p className="mt-2 text-sm text-ember">{notice}</p> : null}
              <dl className="mt-6 space-y-2 text-sm tabular-nums">
                <Row label="Goods" value={formatCents(summary.shelfGoodsCents)} />
                {summary.packSavingsCents > 0 ? <Row label="Pack savings" value={`−${formatCents(summary.packSavingsCents)}`} /> : null}
                {summary.discountCents > 0 ? <Row label="Discount" value={`−${formatCents(summary.discountCents)}`} /> : null}
                <Row label="Delivery" value="At checkout" />
              </dl>
              <div className="mt-5 flex items-baseline justify-between border-t border-black/10 pt-4">
                <span className="text-sm">Estimated total</span>
                <span className="font-serif text-2xl tabular-nums">{formatCents(summary.goodsCents - summary.discountCents)}</span>
              </div>
              <Link href="/checkout" className="mt-6 flex h-12 items-center justify-center rounded-full bg-ink text-sm font-medium text-white">
                Proceed to checkout
              </Link>
              <p className="mt-3 text-center text-xs leading-5 text-ink/55">Delivery and store credit are settled on the next step.</p>
              <button
                type="button"
                className="mt-4 w-full text-center text-sm text-ink/55 underline underline-offset-4"
                onClick={() => {
                  clearCart();
                  setKeep(false);
                  void fetch("/api/keep-offer", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ action: "clear" }),
                  });
                }}
              >
                Clear bag
              </button>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}

function Milestone({ label, remaining, goal, done }: { label: string; remaining: number; goal: number; done: string }) {
  const unlocked = remaining <= 0;
  const width = Math.min(100, ((goal - remaining) / goal) * 100);
  return (
    <div>
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span>{unlocked ? done : label}</span>
        <span className="tabular-nums text-ink/60">{unlocked ? "Unlocked" : formatCents(remaining)}</span>
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white">
        <div className="h-full bg-ink" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink/70">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
