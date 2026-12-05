"use client";

import Link from "next/link";
import { useState } from "react";
import type { AccountPartnerMetrics } from "@/components/account/types";
import { FunnelChart, RevenueBandChart } from "@/components/ui/charts";
import { formatCents, formatShortDate } from "@/lib/format";

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-black/[0.09] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
      <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink/50">{label}</p>
      <p className="tabular mt-1 font-serif text-2xl tracking-tight text-ink">{value}</p>
      {sub ? <p className="mt-0.5 text-[11.5px] text-ink/55">{sub}</p> : null}
    </div>
  );
}

export function PartnerRoom({ metrics }: { metrics: AccountPartnerMetrics }) {
  const [copied, setCopied] = useState(false);
  const { affiliate } = metrics;
  const shareUrl = `https://onebodytemple.co.za/shop?ref=${affiliate.code}`;

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  const conversionPct =
    metrics.referredVisits > 0
      ? Math.round((metrics.paidOrders / metrics.referredVisits) * 100)
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">Partner Dashboard</h1>
        <p className="mt-1 text-sm text-ink/65">
          Your code, the visits it brings, and the commission it earns.
        </p>
      </div>

      <section
        className="relative overflow-hidden rounded-3xl p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_20px_38px_-16px_rgba(14,14,14,0.42)] sm:p-8"
        style={{
          background: "linear-gradient(140deg, #0A0A0A 0%, #1B1917 48%, #3A342E 85%, #736B60 135%)",
        }}
      >
        <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white ring-1 ring-white/20">
              {affiliate.status === "active" ? "Active partner" : "Paused partner"}
            </span>
            <p className="mt-3 font-mono text-3xl tracking-tight text-white sm:text-4xl">
              {affiliate.code}
            </p>
            <p className="mt-1.5 text-xs text-white/70">
              Buyers get {affiliate.discountPercent}% off · You earn {affiliate.commissionPercent}%
              commission on paid orders
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => copy(shareUrl)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-ink shadow-sm transition hover:bg-bone active:translate-y-px"
            >
              <span>{copied ? "Link copied" : "Copy share link"}</span>
            </button>
            <Link
              href="/affiliate"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/14 px-4 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/22"
            >
              <span>Agreement, bank &amp; payouts</span>
              <span aria-hidden>↗</span>
            </Link>
          </div>
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-3 border-t border-white/14 pt-4 sm:grid-cols-4">
          <div>
            <span className="block text-[11px] text-white/60">Available to request</span>
            <span className="tabular mt-0.5 block text-sm font-semibold text-white">
              {formatCents(metrics.availableToRequestCents)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-white/60">Lifetime earned</span>
            <span className="tabular mt-0.5 block text-sm font-semibold text-white">
              {formatCents(metrics.lifetimeEarnedCents)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-white/60">Attributed revenue</span>
            <span className="tabular mt-0.5 block text-sm font-semibold text-white">
              {formatCents(metrics.attributedRevenueCents)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] text-white/60">Agreement</span>
            <span className="mt-0.5 block text-sm font-semibold text-white">
              {metrics.agreementSigned ? "Signed" : "Signature needed"}
            </span>
          </div>
        </div>
      </section>

      {!metrics.agreementSigned ? (
        <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-[13px] text-[#92400E]">
          Sign the partner agreement to request payouts.{" "}
          <Link href="/affiliate" className="font-semibold underline underline-offset-4">
            Open the Partner Portal
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Referred visits"
          value={String(metrics.referredVisits)}
          sub={conversionPct === null ? "No visits yet" : `${conversionPct}% became paid orders`}
        />
        <Stat
          label="Paid orders"
          value={String(metrics.paidOrders)}
          sub={`${metrics.waitingOrders} awaiting payment`}
        />
        <Stat
          label="Commission on paid"
          value={formatCents(metrics.commissionCents)}
          sub={`${affiliate.commissionPercent}% of attributed revenue`}
        />
        <Stat
          label="Pending payout"
          value={formatCents(metrics.pendingPayoutCents)}
          sub="awaiting approval"
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)] lg:col-span-7">
          <div className="border-b border-black/[0.08] px-5 py-4">
            <h2 className="font-serif text-lg tracking-tight text-ink">Attributed revenue</h2>
            <p className="text-xs text-ink/60">Last 30 days of paid orders using your code.</p>
          </div>
          <div className="px-3 py-4">
            <RevenueBandChart data={metrics.byDay} hasPrevious={false} />
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)] lg:col-span-5">
          <div className="border-b border-black/[0.08] px-5 py-4">
            <h2 className="font-serif text-lg tracking-tight text-ink">From visit to delivery</h2>
            <p className="text-xs text-ink/60">How far the people you refer go.</p>
          </div>
          <div className="px-3 py-4">
            <FunnelChart steps={metrics.funnel} />
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)] lg:col-span-5">
          <div className="border-b border-black/[0.08] px-5 py-4">
            <h2 className="font-serif text-lg tracking-tight text-ink">Top pieces</h2>
            <p className="text-xs text-ink/60">What your referrals buy.</p>
          </div>
          {metrics.topProducts.length === 0 ? (
            <div className="p-6">
              <div className="rounded-xl border border-black/[0.07] bg-[#F8F7F4] p-5">
                <p className="text-sm font-semibold text-ink">No attributed orders yet</p>
                <p className="mt-1 text-xs leading-5 text-ink/65">
                  Share your link and the first attributed sale will appear here.
                </p>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-black/[0.07]">
              {metrics.topProducts.map((product) => (
                <li key={product.slug} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{product.name}</p>
                    <p className="tabular text-xs text-ink/60">
                      {product.units} {product.units === 1 ? "piece" : "pieces"}
                    </p>
                  </div>
                  <p className="tabular shrink-0 font-serif text-base text-ink">
                    {formatCents(product.cents)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-black/[0.08] px-5 py-4">
            <div>
              <h2 className="font-serif text-lg tracking-tight text-ink">Recent orders</h2>
              <p className="text-xs text-ink/60">Buyer details are never shown.</p>
            </div>
            <span className="tabular rounded-lg bg-bone px-2.5 py-1 text-xs font-semibold text-ink">
              {metrics.recentOrders.length}
            </span>
          </div>
          {metrics.recentOrders.length === 0 ? (
            <div className="p-6">
              <div className="rounded-xl border border-black/[0.07] bg-[#F8F7F4] p-5">
                <p className="text-sm font-semibold text-ink">Nothing attributed yet</p>
                <p className="mt-1 text-xs leading-5 text-ink/65">
                  When someone buys with your code and the payment clears, the order lands here.
                </p>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-black/[0.07]">
              {metrics.recentOrders.map((order) => (
                <li
                  key={order._id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[13px] font-semibold text-ink">
                      {order.reference ?? "Order"}
                    </p>
                    <p className="tabular text-xs text-ink/60">
                      {formatShortDate(order.createdAt)} · {order.units}{" "}
                      {order.units === 1 ? "piece" : "pieces"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="tabular font-serif text-base text-ink">{formatCents(order.cents)}</p>
                    <p className="tabular text-[11px] text-[#166534]">
                      +{formatCents(order.commissionCents)} commission
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
