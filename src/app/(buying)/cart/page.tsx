"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BuyingHeader } from "@/components/buying/buying-chrome";
import { ProductCard } from "@/components/site/product-card";
import { getAllProducts } from "@/data/products";
import { trackShopEvent } from "@/lib/analytics-client";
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
    trackShopEvent("cart_viewed", { surface: "page" });
    const saved = window.sessionStorage.getItem("obt.promo");
    if (saved) {
      try {
        const promo = JSON.parse(saved) as { code?: string; percent?: number; kind?: "affiliate" | "broadcast" };
        setCode(promo.code ?? "");
        setPercent(promo.percent ?? 0);
        setKind(promo.kind ?? null);
      } catch {
        // ignore invalid json
      }
    }
    fetch("/api/keep-offer")
      .then((r) => r.json())
      .then((d: { active?: boolean }) => setKeep(Boolean(d.active)))
      .catch(() => null);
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
    setCode(trimmed.toUpperCase());
    window.sessionStorage.setItem(
      "obt.promo",
      JSON.stringify({ code: trimmed.toUpperCase(), percent: nextPercent, kind: data.kind ?? null }),
    );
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
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8 sm:py-12">
        {lines.length === 0 ? (
          <div>
            <h1 className="font-serif text-5xl tracking-tight">Empty bag</h1>
            <Link
              href="/shop"
              className="mt-6 inline-flex h-11 items-center rounded-xl bg-ember px-6 text-sm font-medium text-white transition hover:opacity-95"
            >
              Explore the range
            </Link>
            <div className="mt-12 border-t border-black/10 pt-10">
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
              <h1 className="font-serif text-5xl tracking-tight">Bag</h1>

              {keep && percent === 0 ? (
                <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-ember/30 bg-bone px-4 py-3 text-sm">
                  <span>5% off to keep your bag. Valid for two hours when no code is applied.</span>
                  <span className="tabular shrink-0 font-semibold text-ember">-5%</span>
                </div>
              ) : null}

              <ul className="mt-6 divide-y divide-black/10 border-y border-black/10">
                {summary.lines.map((line) => {
                  const units = line.qty * line.packSize;
                  const shelf = line.unitShelfCents * units;
                  return (
                    <li
                      key={line.id}
                      className="grid grid-cols-[5.5rem_1fr] gap-4 py-6 sm:grid-cols-[7rem_1fr]"
                    >
                      <Link
                        href={`/product/${line.slug}`}
                        className="block aspect-[4/5] rounded-xl border border-black/10 bg-white p-1"
                      >
                        {line.image ? (
                          <img src={line.image} alt="" className="h-full w-full object-contain" />
                        ) : null}
                      </Link>
                      <div className="min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <Link href={`/product/${line.slug}`} className="font-medium text-ink hover:underline">
                              {line.name}
                            </Link>
                            <p className="mt-0.5 text-sm text-ink/60">
                              {line.color} · {line.size}
                            </p>
                            {units > 1 ? (
                              <p className="tabular mt-0.5 text-xs text-ink/55">
                                {formatCents(Math.round(line.lineTotalCents / units))} per piece
                              </p>
                            ) : null}
                            {shelf > line.lineTotalCents ? (
                              <p className="tabular mt-1 text-xs font-medium text-ember">
                                Pack saving {formatCents(shelf - line.lineTotalCents)}
                              </p>
                            ) : null}
                          </div>
                          <div className="text-right">
                            <p className="tabular font-semibold">{formatCents(line.lineTotalCents)}</p>
                            {shelf > line.lineTotalCents ? (
                              <p className="tabular text-xs text-ink/40 line-through">{formatCents(shelf)}</p>
                            ) : null}
                          </div>
                        </div>

                        {line.founderPack ? (
                          <p className="mt-3 inline-flex rounded-lg bg-bone px-3 py-1 text-xs font-medium text-ink">
                            Founder&apos;s Pack · One of each colour · Numbered certificate
                          </p>
                        ) : line.packEligible ? (
                          <div className="mt-3.5 inline-flex max-w-full flex-wrap gap-1 rounded-xl bg-bone p-1">
                            {PACK_TIERS.map((pack) => (
                              <button
                                key={pack.size}
                                type="button"
                                onClick={() => line.id && setCartPack(line.id, pack.size)}
                                className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                                  line.packSize === pack.size
                                    ? "bg-ink text-white"
                                    : "text-ink/80 hover:text-ink"
                                }`}
                              >
                                {pack.label}
                                {pack.discountPercent > 0 ? (
                                  <span
                                    className={`ml-1 ${
                                      line.packSize === pack.size ? "text-white/75" : "text-ember"
                                    }`}
                                  >
                                    -{pack.discountPercent}%
                                  </span>
                                ) : null}
                              </button>
                            ))}
                          </div>
                        ) : null}

                        <div className="mt-4 flex items-center gap-2">
                          <div className="inline-flex h-9 items-center rounded-xl border border-black/15 bg-white">
                            <button
                              type="button"
                              className="grid h-full w-8 place-items-center text-sm hover:bg-bone"
                              onClick={() => line.id && setCartQty(line.id, line.qty - 1)}
                              aria-label="Decrease quantity"
                            >
                              −
                            </button>
                            <span className="tabular w-7 text-center text-sm font-medium">{line.qty}</span>
                            <button
                              type="button"
                              className="grid h-full w-8 place-items-center text-sm hover:bg-bone"
                              onClick={() => line.id && setCartQty(line.id, line.qty + 1)}
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            className="ml-auto text-xs font-medium text-ink/60 underline underline-offset-4 hover:text-ink"
                            onClick={() => line.id && onRemove(line.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <aside className="rounded-2xl border border-black/10 bg-bone p-6 sm:p-7 lg:sticky lg:top-24">
              <h2 className="font-serif text-3xl tracking-tight">Summary</h2>

              <div className="mt-5 space-y-3.5 rounded-xl bg-white p-4 ring-1 ring-black/5">
                <Milestone
                  label="Free standard delivery"
                  remaining={summary.freeDeliveryRemainingCents}
                  goal={100_000}
                  done="Free standard delivery unlocked"
                />
                <Milestone
                  label="R150 next-order credit"
                  remaining={summary.creditThresholdRemainingCents}
                  goal={180_000}
                  done="Earns R150 next-order credit"
                />
              </div>

              {percent > 0 ? (
                <div className="mt-5 flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 text-sm ring-1 ring-black/10">
                  <span className="font-mono text-xs font-semibold">
                    {code} (-{percent}%)
                  </span>
                  <button type="button" onClick={clearCode} className="text-xs text-ink/60 hover:text-ink">
                    Remove
                  </button>
                </div>
              ) : (
                <div className="mt-5 flex h-11 items-center gap-1.5 rounded-xl border border-black/15 bg-white pl-3.5 pr-1.5 focus-within:border-ember focus-within:ring-2 focus-within:ring-ember/20">
                  <input
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void applyCode();
                      }
                    }}
                    aria-label="Promo or partner code"
                    placeholder="Partner or promo code"
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink/40"
                  />
                  <button
                    type="button"
                    onClick={applyCode}
                    className="h-8 rounded-lg bg-ink px-3.5 text-xs font-medium text-white hover:bg-black"
                  >
                    Apply
                  </button>
                </div>
              )}
              {notice ? <p className="mt-2 text-xs font-medium text-ember">{notice}</p> : null}

              <dl className="tabular mt-6 space-y-2 text-sm">
                <Row label="Goods (shelf)" value={formatCents(summary.shelfGoodsCents)} />
                {summary.packSavingsCents > 0 ? (
                  <Row label="Pack saving" value={`-${formatCents(summary.packSavingsCents)}`} accent />
                ) : null}
                {summary.discountCents > 0 ? (
                  <Row
                    label={
                      summary.discountKind === "keep_offer"
                        ? "Keep-offer (5%)"
                        : `Code (${code})`
                    }
                    value={`-${formatCents(summary.discountCents)}`}
                    accent
                  />
                ) : null}
              </dl>

              <div className="mt-5 flex items-baseline justify-between border-t border-black/10 pt-4">
                <span className="text-sm font-medium">Goods total</span>
                <span className="font-serif text-2xl tabular">
                  {formatCents(summary.goodsCents - summary.discountCents)}
                </span>
              </div>

              <Link
                href="/checkout"
                className="mt-6 flex h-11 items-center justify-center rounded-xl bg-ember text-sm font-semibold text-white transition hover:opacity-95"
              >
                Continue to checkout
              </Link>

              <button
                type="button"
                className="mt-3 w-full text-center text-xs text-ink/55 underline underline-offset-4 hover:text-ink"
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

function Milestone({
  label,
  remaining,
  goal,
  done,
}: {
  label: string;
  remaining: number;
  goal: number;
  done: string;
}) {
  const unlocked = remaining <= 0;
  const width = Math.min(100, Math.max(0, ((goal - remaining) / goal) * 100));
  return (
    <div>
      <p className="flex items-baseline justify-between gap-3 text-xs">
        <span className="font-medium text-ink">{unlocked ? done : label}</span>
        <span className="tabular text-ink/60">
          {unlocked ? "Unlocked" : `${formatCents(remaining)} away`}
        </span>
      </p>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bone">
        <div
          className={`h-full rounded-full transition-all ${unlocked ? "bg-ember" : "bg-ink"}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink/70">{label}</dt>
      <dd className={accent ? "font-medium text-ember" : "text-ink"}>{value}</dd>
    </div>
  );
}
