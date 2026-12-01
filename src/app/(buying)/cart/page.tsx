"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DarkBar } from "@/components/dark/chrome";
import { clearCart, removeCartLine, setCartPack, setCartQty, useCartLines } from "@/lib/cart-store";
import { formatCents } from "@/lib/format";
import { orderSummary } from "@/lib/order-summary";

const PACKS = [
  { size: 1 as const, label: "One" },
  { size: 3 as const, label: "Three" },
  { size: 5 as const, label: "A week" },
];

export default function CartPage() {
  const lines = useCartLines();
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState(0);
  const [kind, setKind] = useState<"affiliate" | "broadcast" | null>(null);
  const [keep, setKeep] = useState(false);
  const summary = orderSummary({
    lines,
    codePercent: percent,
    codeKind: kind,
    keepOfferActive: keep && percent === 0,
    deliveryMethod: null,
  });

  useEffect(() => {
    const saved = window.sessionStorage.getItem("obt.promo");
    if (saved) {
      const promo = JSON.parse(saved) as { code?: string; percent?: number; kind?: "affiliate" | "broadcast" };
      setCode(promo.code ?? "");
      setPercent(promo.percent ?? 0);
      setKind(promo.kind ?? null);
    }
    void fetch("/api/keep-offer")
      .then((response) => response.json())
      .then((data: { active?: boolean }) => setKeep(Boolean(data.active)));
  }, []);

  async function applyCode() {
    const response = await fetch(`/api/codes?code=${encodeURIComponent(code)}`);
    const data = (await response.json()) as { percent?: number; kind?: "affiliate" | "broadcast" };
    const next = { code, percent: data.percent ?? 0, kind: data.kind ?? null };
    setPercent(next.percent);
    setKind(next.kind);
    window.sessionStorage.setItem("obt.promo", JSON.stringify(next));
  }

  async function onRemove(id: string) {
    const remaining = lines.filter((line) => line.id !== id);
    removeCartLine(id);
    if (remaining.length === 0) {
      setKeep(false);
      await fetch("/api/keep-offer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "clear" }) });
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
      <DarkBar backHref="/shop" backLabel="Shop" section="Bag" count={lines.reduce((sum, line) => sum + line.qty, 0)} />
      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 lg:grid-cols-[1.4fr_0.8fr]">
        <section className="space-y-4">
          <h1 className="font-serif text-4xl">Bag</h1>
          {keep && percent === 0 ? <p className="rounded-xl bg-[#141414] px-4 py-3 text-sm">5% to keep this order. It lasts two hours.</p> : null}
          {lines.length === 0 ? <p>Your bag is empty.</p> : null}
          {lines.map((line) => (
            <article key={line.id} className="flex gap-4 rounded-xl bg-[#141414] p-4">
              {line.image ? <img src={line.image} alt="" className="h-24 w-20 object-contain" /> : null}
              <div className="flex-1">
                <p>{line.name}</p>
                <p className="text-sm text-white/60">
                  {line.color} · {line.size}
                </p>
                {line.packEligible ? (
                  <div className="mt-3 flex gap-2">
                    {PACKS.map((pack) => (
                      <button
                        key={pack.size}
                        type="button"
                        onClick={() => setCartPack(line.id, pack.size)}
                        className={`h-11 rounded-xl px-3 text-sm ${line.packSize === pack.size ? "bg-[#C2410C] text-[#0A0A0A]" : "bg-[#101010]"}`}
                      >
                        {pack.label}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="mt-3 flex items-center gap-2">
                  <button type="button" className="h-11 w-11 rounded-xl bg-[#101010]" onClick={() => setCartQty(line.id, line.qty - 1)} aria-label="Decrease quantity">
                    −
                  </button>
                  <span className="tabular-nums">{line.qty}</span>
                  <button type="button" className="h-11 w-11 rounded-xl bg-[#101010]" onClick={() => setCartQty(line.id, line.qty + 1)} aria-label="Increase quantity">
                    +
                  </button>
                  <button type="button" className="ml-auto text-sm" onClick={() => onRemove(line.id)}>
                    Remove
                  </button>
                </div>
              </div>
              <p className="tabular-nums">{formatCents(summary.lines.find((item) => item.slug === line.slug && item.size === line.size && item.color === line.color)?.lineTotalCents ?? 0)}</p>
            </article>
          ))}
        </section>
        <aside className="h-fit rounded-xl bg-[#151515] p-5 lg:sticky lg:top-20">
          <p className="text-sm text-white/70">
            {summary.freeDeliveryRemainingCents > 0
              ? `${formatCents(summary.freeDeliveryRemainingCents)} to free standard delivery`
              : "Standard delivery is free"}
          </p>
          <div className="mt-3 h-1 overflow-hidden rounded bg-[#262626]">
            <div className="h-full bg-[#C2410C]" style={{ width: `${Math.min(100, ((100_000 - summary.freeDeliveryRemainingCents) / 100_000) * 100)}%` }} />
          </div>
          <p className="mt-4 text-sm text-white/70">
            {summary.creditThresholdRemainingCents > 0
              ? `${formatCents(summary.creditThresholdRemainingCents)} to R150 next-order credit`
              : "This order earns R150 next-order credit"}
          </p>
          <div className="mt-3 h-1 overflow-hidden rounded bg-[#262626]">
            <div className="h-full bg-white" style={{ width: `${Math.min(100, ((180_000 - summary.creditThresholdRemainingCents) / 180_000) * 100)}%` }} />
          </div>
          <label className="mt-5 block text-sm">
            Code
            <input value={code} onChange={(event) => setCode(event.target.value)} className="mt-1 h-11 w-full rounded-xl bg-[#101010] px-3 outline-none focus:ring-2 focus:ring-[#C2410C]" />
          </label>
          <button type="button" onClick={applyCode} className="mt-2 text-sm">
            Apply
          </button>
          <dl className="mt-5 space-y-2 text-sm tabular-nums">
            <div className="flex justify-between"><dt>Goods</dt><dd>{formatCents(summary.shelfGoodsCents)}</dd></div>
            {summary.packSavingsCents > 0 ? <div className="flex justify-between"><dt>Pack</dt><dd>−{formatCents(summary.packSavingsCents)}</dd></div> : null}
            {summary.discountCents > 0 ? <div className="flex justify-between"><dt>Discount</dt><dd>−{formatCents(summary.discountCents)}</dd></div> : null}
            <div className="flex justify-between text-base"><dt>Total</dt><dd>{formatCents(summary.totalCents)}</dd></div>
          </dl>
          <Link href="/checkout" className="mt-5 block rounded-xl bg-[#C2410C] py-3 text-center font-medium text-[#0A0A0A]">
            Checkout
          </Link>
          {lines.length > 0 ? (
            <button
              type="button"
              className="mt-3 text-sm text-white/60"
              onClick={() => {
                clearCart();
                setKeep(false);
                void fetch("/api/keep-offer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "clear" }) });
              }}
            >
              Empty bag
            </button>
          ) : null}
        </aside>
      </main>
    </>
  );
}
