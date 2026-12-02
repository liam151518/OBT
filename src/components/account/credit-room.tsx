"use client";

import Link from "next/link";
import type { AccountCreditWallet } from "@/components/account/types";
import { openBagDrawer, useCartLines } from "@/lib/cart-store";
import { formatCents, formatShortDate } from "@/lib/format";
import { pieceCount } from "@/lib/order-summary";

export function CreditRoom({ wallet }: { wallet: AccountCreditWallet }) {
  const lines = useCartLines();
  const bagUnits = pieceCount(lines);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">Store Credit</h1>
        <p className="mt-1 text-sm text-ink/65">
          Automatic ZAR balance applied at checkout before courier rates are calculated.
        </p>
      </div>

      {/* HERO WALLET CARD */}
      <section
        className="relative overflow-hidden rounded-3xl p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_20px_38px_-16px_rgba(14,14,14,0.42)] sm:p-8"
        style={{
          background:
            "linear-gradient(140deg, #0A0A0A 0%, #1B1917 48%, #3A342E 85%, #736B60 135%)",
        }}
      >
        <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="inline-flex items-center rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white ring-1 ring-white/20">
              One Body Temple Wallet
            </span>
            <p className="tabular mt-3 font-serif text-4xl tracking-tight text-white sm:text-5xl">
              {formatCents(wallet.availableCents)}
            </p>
            <p className="mt-1.5 text-xs text-white/70">
              {wallet.expiringSoonAt
                ? `Active balance · Next expiry ${formatShortDate(wallet.expiringSoonAt)}`
                : "No expiring balance right now · Credits stay active for 90 days from issue"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {bagUnits > 0 ? (
              <button
                type="button"
                onClick={openBagDrawer}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-ink shadow-sm transition hover:bg-bone active:translate-y-px"
              >
                <span>Apply in bag ({bagUnits})</span>
                <span aria-hidden>→</span>
              </button>
            ) : null}
            <Link
              href="/shop"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/14 px-4 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/22 active:translate-y-px"
            >
              <span>Shop catalog</span>
              <span aria-hidden>↗</span>
            </Link>
          </div>
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-3 border-t border-white/14 pt-4 sm:grid-cols-3">
          <div>
            <span className="block text-[11px] text-white/60">Available now</span>
            <span className="tabular mt-0.5 block text-sm font-semibold text-white">
              {formatCents(wallet.availableCents)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-white/60">Lifetime earned</span>
            <span className="tabular mt-0.5 block text-sm font-semibold text-white">
              {formatCents(wallet.lifetimeEarnedCents)}
            </span>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <span className="block text-[11px] text-white/60">Next-order reward rule</span>
            <span className="tabular mt-0.5 block text-sm font-semibold text-white">
              R 150 over R 1,800 net
            </span>
          </div>
        </div>
      </section>

      {/* 12-COLUMN LEDGER + MILESTONES */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-black/[0.08] px-5 py-4">
            <div>
              <h2 className="font-serif text-lg tracking-tight text-ink">Credit Ledger</h2>
              <p className="text-xs text-ink/60">Every grant, application, and 90-day window.</p>
            </div>
            <span className="tabular rounded-lg bg-bone px-2.5 py-1 text-xs font-semibold text-ink">
              {wallet.entries.length} {wallet.entries.length === 1 ? "entry" : "entries"}
            </span>
          </div>

          {wallet.entries.length === 0 ? (
            <div className="p-6">
              <div className="rounded-xl border border-black/[0.07] bg-[#F8F7F4] p-5">
                <p className="text-sm font-semibold text-ink">No credit entries yet</p>
                <p className="mt-1 text-xs leading-5 text-ink/65">
                  When an order crosses R 1,800 net goods (for example a 5-Pack or Washed Cotton
                  Founder&apos;s Pack), R 150 store credit lands here automatically the moment
                  payment clears.
                </p>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-black/[0.07]">
              {wallet.entries.map((entry) => {
                const statusBadge =
                  entry.status === "active"
                    ? "bg-ink text-white"
                    : entry.status === "used"
                      ? "bg-bone text-ink"
                      : "bg-black/[0.06] text-ink/55";
                const statusLabel =
                  entry.status === "active"
                    ? "Active"
                    : entry.status === "used"
                      ? "Applied"
                      : "Expired";

                return (
                  <li
                    key={entry._id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">
                          {entry.earnedFromReference
                            ? `Order reward · ${entry.earnedFromReference}`
                            : "Member credit grant"}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${statusBadge}`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <p className="tabular mt-0.5 text-xs text-ink/60">
                        Issued {formatShortDate(entry.createdAt)} ·{" "}
                        {entry.status === "used" && entry.spentOnReference
                          ? `Used on ${entry.spentOnReference}`
                          : `Valid until ${formatShortDate(entry.expiresAt)}`}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="tabular font-serif text-lg text-ink">
                        {formatCents(entry.remainingCents)}
                      </p>
                      <p className="tabular text-[11px] text-ink/55">
                        of {formatCents(entry.amountCents)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="space-y-4 lg:col-span-5">
          <section className="rounded-2xl border border-black/[0.09] bg-white p-5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
            <h2 className="font-serif text-lg tracking-tight text-ink">How Store Credit Works</h2>
            <ol className="mt-4 space-y-3 text-xs leading-5 text-ink/75">
              <li className="flex gap-3 rounded-xl bg-[#F8F7F4] p-3">
                <span className="tabular grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-ink text-[11px] font-semibold text-white">
                  1
                </span>
                <div>
                  <p className="font-semibold text-ink">Earn R 150 over R 1,800 net</p>
                  <p className="mt-0.5 text-ink/65">
                    Qualifying paid orders automatically issue R 150 next-order store credit, valid
                    for 90 days.
                  </p>
                </div>
              </li>
              <li className="flex gap-3 rounded-xl bg-[#F8F7F4] p-3">
                <span className="tabular grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-ink text-[11px] font-semibold text-white">
                  2
                </span>
                <div>
                  <p className="font-semibold text-ink">Stack with multi-tee packs</p>
                  <p className="mt-0.5 text-ink/65">
                    3-Packs save 15% with free standard courier. 5-Packs and Founder&apos;s Packs
                    save 20%.
                  </p>
                </div>
              </li>
              <li className="flex gap-3 rounded-xl bg-[#F8F7F4] p-3">
                <span className="tabular grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-ink text-[11px] font-semibold text-white">
                  3
                </span>
                <div>
                  <p className="font-semibold text-ink">Zero manual codes at checkout</p>
                  <p className="mt-0.5 text-ink/65">
                    Signed into your account, your earliest-expiring credit is applied automatically
                    on `/checkout`.
                  </p>
                </div>
              </li>
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
