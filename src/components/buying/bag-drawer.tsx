"use client";

import Link from "next/link";
import { useEffect } from "react";
import { closeBagDrawer, removeCartLine, setCartPack, setCartQty, useCartLines } from "@/lib/cart-store";
import { formatCents } from "@/lib/format";
import { orderSummary, packTier, pieceCount } from "@/lib/order-summary";

export function BagDrawer() {
  const lines = useCartLines();
  const summary = orderSummary({ lines, deliveryMethod: null });
  const count = pieceCount(lines);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeBagDrawer();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[70] bg-ink/40" onClick={closeBagDrawer}>
      <aside
        className="ml-auto flex h-full w-[min(26rem,100%)] flex-col bg-white text-ink shadow-[0_24px_80px_rgba(14,14,14,0.18)]"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-label="Bag"
      >
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-4">
          <h2 className="font-serif text-3xl tracking-tight">Bag</h2>
          <button type="button" onClick={closeBagDrawer} className="text-sm underline underline-offset-4">
            Close
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5">
          {lines.length === 0 ? (
            <p className="py-12 text-sm leading-6 text-ink/70">Your bag is empty. The collection is still on the shop.</p>
          ) : (
            <ul>
              {summary.lines.map((line) => (
                <li key={line.id} className="flex gap-4 border-b border-black/10 py-5">
                  {line.image ? (
                    <img src={line.image} alt="" className="h-28 w-20 bg-white object-contain" />
                  ) : (
                    <span className="h-28 w-20 bg-bone" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium">{line.name}</p>
                      <p className="tabular-nums text-sm">{formatCents(line.lineTotalCents)}</p>
                    </div>
                    <p className="mt-1 text-sm text-ink/60">
                      {line.color} · {line.size}
                      {line.founderPack
                        ? " · Founder's Pack · one of each color"
                        : line.packSize > 1
                          ? ` · ${packTier(line.packSize).label} · ${line.packSize} ${line.slug === "crew-socks" ? "pairs" : "tees"}`
                          : ""}
                    </p>
                    {line.packEligible && !line.founderPack && line.packSize === 1 && line.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (line.id) setCartPack(line.id, 3);
                        }}
                        className="mt-2 text-left text-xs font-medium text-ember"
                      >
                        Switch to 3-Pack (save 15%)
                      </button>
                    ) : null}
                    <div className="mt-3 flex items-center gap-2">
                      <button type="button" className="grid h-8 w-8 place-items-center rounded-full border border-black/15" onClick={() => line.id && setCartQty(line.id, line.qty - 1)} aria-label="Decrease quantity">
                        −
                      </button>
                      <span className="w-6 text-center text-sm tabular-nums">{line.qty}</span>
                      <button type="button" className="grid h-8 w-8 place-items-center rounded-full border border-black/15" onClick={() => line.id && setCartQty(line.id, line.qty + 1)} aria-label="Increase quantity">
                        +
                      </button>
                      <button type="button" className="ml-auto text-xs uppercase tracking-[0.14em] text-ink/55" onClick={() => line.id && removeCartLine(line.id)}>
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t border-black/10 bg-bone px-5 py-5">
          <p className="text-sm text-ink/70">
            {summary.freeDeliveryRemainingCents > 0
              ? `${formatCents(summary.freeDeliveryRemainingCents)} to free standard delivery`
              : "Standard delivery is free"}
          </p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white">
            <div className="h-full bg-ink" style={{ width: `${Math.min(100, ((100_000 - summary.freeDeliveryRemainingCents) / 100_000) * 100)}%` }} />
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-sm">Subtotal</span>
            <span className="font-serif text-2xl tabular-nums">{formatCents(summary.goodsCents - summary.discountCents)}</span>
          </div>
          <p className="mt-1 text-xs text-ink/55">{count} {count === 1 ? "piece" : "pieces"} · delivery at checkout</p>
          {lines.length > 0 ? (
            <Link href="/checkout" onClick={closeBagDrawer} className="mt-4 block rounded-full bg-ink py-3 text-center text-sm font-medium text-white">
              Proceed to checkout
            </Link>
          ) : (
            <Link href="/shop" onClick={closeBagDrawer} className="mt-4 block rounded-full bg-ink py-3 text-center text-sm font-medium text-white">
              Explore the collection
            </Link>
          )}
          <Link href="/cart" onClick={closeBagDrawer} className="mt-2 block py-2 text-center text-sm underline underline-offset-4">
            View full bag
          </Link>
        </div>
      </aside>
    </div>
  );
}
