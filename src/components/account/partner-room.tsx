"use client";

import Link from "next/link";
import { useState } from "react";
import { PartnerOnboarding } from "@/components/account/partner-onboarding";
import type { AccountPartnerMetrics } from "@/components/account/types";
import {
  FunnelChart,
  OrdersDonut,
  RevenueBandChart,
  SolidArcGauge,
  Sparkline,
} from "@/components/ui/charts";
import { formatCents, formatDateTime, formatShortDate } from "@/lib/format";
import { LEGAL_REVIEW_NOTICE } from "@/lib/partner-agreement";

const FIELD =
  "h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10";
const PRIMARY =
  "inline-flex h-11 items-center justify-center rounded-xl bg-ink px-5 text-sm font-semibold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-45";
const GHOST =
  "inline-flex h-9 items-center rounded-xl border border-black/12 px-3.5 text-xs font-semibold text-ink transition hover:bg-bone";

function Band({
  title,
  sub,
  right,
  children,
  className = "",
  bodyClass = "p-5",
}: {
  title: string;
  sub?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClass?: string;
}) {
  return (
    <section
      className={`flex flex-col overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)] ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.08] px-5 py-3.5">
        <div>
          <h2 className="font-serif text-base tracking-tight text-ink">{title}</h2>
          {sub ? <p className="text-[11.5px] text-ink/55">{sub}</p> : null}
        </div>
        {right}
      </div>
      <div className={`flex-1 ${bodyClass}`}>{children}</div>
    </section>
  );
}

function Pill({ tone, children }: { tone: "ok" | "wait" | "off"; children: React.ReactNode }) {
  const cls =
    tone === "ok"
      ? "bg-[#F0FDF4] text-[#166534] ring-[#BBF7D0]"
      : tone === "wait"
        ? "bg-[#FFFBEB] text-[#92400E] ring-[#FDE68A]"
        : "bg-[#F4F4F1] text-[#5C5C5C] ring-[#E4E4E0]";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${cls}`}>
      {children}
    </span>
  );
}

/** One figure with a trend line underneath, so a number reads as a stat. */
function Figure({
  label,
  value,
  sub,
  series,
}: {
  label: string;
  value: string;
  sub?: string;
  series?: number[];
}) {
  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-black/[0.09] bg-white p-4 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
      <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-ink/45">{label}</p>
      <div className="mt-2">
        <p className="tabular font-serif text-2xl leading-none tracking-tight text-ink">{value}</p>
        {series && series.length > 1 ? (
          <div className="mt-2">
            <Sparkline values={series} />
          </div>
        ) : null}
        {sub ? <p className="mt-2 text-[11px] text-ink/55">{sub}</p> : null}
      </div>
    </div>
  );
}

/** A dense summary line with an inline trigger, so a panel is not a wall of text. */
function Row({
  title,
  value,
  detail,
  action,
  onAction,
}: {
  title: string;
  value: string;
  detail?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ink/45">{title}</p>
        <p className="tabular mt-0.5 truncate text-sm font-semibold text-ink">{value}</p>
        {detail ? <p className="mt-0.5 text-[11.5px] text-ink/55">{detail}</p> : null}
      </div>
      {action && onAction ? (
        <button type="button" onClick={onAction} className={GHOST}>
          {action}
        </button>
      ) : null}
    </div>
  );
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-black/[0.07] bg-[#F8F7F4] p-4">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 text-xs leading-5 text-ink/65">{body}</p>
    </div>
  );
}

export function PartnerRoom({
  metrics,
  onSignAgreement,
  onSaveBank,
  onRequestPayout,
  onSaveOnboarding,
}: {
  metrics: AccountPartnerMetrics;
  onSignAgreement?: (formData: FormData) => Promise<void>;
  onSaveBank?: (formData: FormData) => Promise<void>;
  onRequestPayout?: (amountRands: number, method: "store_credit" | "bank") => Promise<void>;
  onSaveOnboarding?: (formData: FormData) => Promise<void>;
}) {
  const { affiliate, agreement, bankSummary, onboarding } = metrics;
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [bankOpen, setBankOpen] = useState(false);
  const [agreementOpen, setAgreementOpen] = useState(false);
  const [method, setMethod] = useState<"store_credit" | "bank">(
    onboarding.preferredPayout ?? "store_credit",
  );
  const [amountRands, setAmountRands] = useState(
    Math.max(50, Math.floor(metrics.availableToRequestCents / 100)),
  );
  const [ownAccount, setOwnAccount] = useState(false);
  const [differentHolder, setDifferentHolder] = useState(false);
  const [accountName, setAccountName] = useState(bankSummary?.accountName ?? "");

  const ready = metrics.agreementSigned;
  const shareUrl = `https://onebodytemple.co.za/shop?ref=${affiliate.code}`;
  const revenueSeries = metrics.byDay.map((d) => d.cents);
  const orderSeries = metrics.byDay.map((d) => d.orders);
  const conversionPct =
    metrics.referredVisits > 0 ? Math.round((metrics.paidOrders / metrics.referredVisits) * 100) : null;
  const bonusRands = method === "store_credit" ? Math.round(amountRands * 0.1) : 0;
  const maxRands = Math.floor(metrics.availableToRequestCents / 100);
  const canPayout =
    ready &&
    metrics.availableToRequestCents >= 5_000 &&
    (method === "store_credit" || Boolean(bankSummary));
  const holderDiffers =
    accountName.trim().length > 1 &&
    (agreement?.signedName ?? "").trim().length > 1 &&
    accountName.trim().toLowerCase() !== (agreement?.signedName ?? "").trim().toLowerCase();

  // Progress toward the R50 minimum payout.
  const payoutGoalCents = 5_000;
  const payoutProgress = Math.min(100, Math.round((metrics.availableToRequestCents / payoutGoalCents) * 100));

  const donutSlices = [
    { key: "paid", label: "Paid", value: metrics.paidOrders, color: "var(--chart-3)" },
    { key: "waiting", label: "Awaiting", value: metrics.waitingOrders, color: "var(--chart-5)" },
  ];

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  async function run(kind: string, task: () => Promise<void>, ok: string) {
    setBusy(kind);
    setError("");
    setNotice("");
    try {
      await task();
      setNotice(ok);
      if (kind === "bank") setBankOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That did not save");
    } finally {
      setBusy("");
    }
  }

  if (!ready) {
    return (
      <PartnerOnboarding
        metrics={metrics}
        onSaveOnboarding={onSaveOnboarding}
        onSignAgreement={onSignAgreement}
        onSaveBank={onSaveBank}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">Partner</h1>
          <p className="mt-1 text-sm text-ink/65">Your code, what it earns, where it goes.</p>
        </div>
        <Link
          href="/account?section=support&topic=Partner%20support"
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-black/12 px-3.5 text-xs font-semibold text-ink transition hover:bg-bone"
        >
          <span>Partner support</span>
          <span aria-hidden>↗</span>
        </Link>
      </div>

      {notice ? (
        <p role="status" className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#166534]">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B]">
          {error}
        </p>
      ) : null}

      {/* HERO PASS */}
      <section
        className="relative overflow-hidden rounded-3xl p-6 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_20px_38px_-16px_rgba(14,14,14,0.42)] sm:p-7"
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
            <p className="mt-3 font-mono text-3xl tracking-tight text-white sm:text-4xl">{affiliate.code}</p>
            <p className="mt-1.5 text-xs text-white/70">
              Buyers get {affiliate.discountPercent}% off · You earn {affiliate.commissionPercent}% on paid orders
            </p>
          </div>
          <button
            type="button"
            onClick={() => copy(shareUrl)}
            className="inline-flex h-10 items-center rounded-xl bg-white px-4 text-xs font-semibold text-ink shadow-sm transition hover:bg-bone active:translate-y-px"
          >
            {copied ? "Link copied" : "Copy share link"}
          </button>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-4 border-t border-white/14 pt-4 sm:grid-cols-4">
          <div>
            <span className="block text-[10.5px] uppercase tracking-[0.08em] text-white/55">Available</span>
            <span className="tabular mt-0.5 block text-lg font-semibold text-white">
              {formatCents(metrics.availableToRequestCents)}
            </span>
          </div>
          <div>
            <span className="block text-[10.5px] uppercase tracking-[0.08em] text-white/55">Lifetime earned</span>
            <span className="tabular mt-0.5 block text-lg font-semibold text-white">
              {formatCents(metrics.lifetimeEarnedCents)}
            </span>
          </div>
          <div>
            <span className="block text-[10.5px] uppercase tracking-[0.08em] text-white/55">Revenue driven</span>
            <span className="tabular mt-0.5 block text-lg font-semibold text-white">
              {formatCents(metrics.attributedRevenueCents)}
            </span>
          </div>
          <div>
            <span className="block text-[10.5px] uppercase tracking-[0.08em] text-white/55">Pending payout</span>
            <span className="tabular mt-0.5 block text-lg font-semibold text-white">
              {formatCents(metrics.pendingPayoutCents)}
            </span>
          </div>
        </div>
      </section>

      {/* FIGURES WITH TRENDS */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Figure
          label="Referred visits"
          value={String(metrics.referredVisits)}
          sub={conversionPct === null ? "No visits yet" : `${conversionPct}% became orders`}
        />
        <Figure label="Paid orders" value={String(metrics.paidOrders)} series={orderSeries} />
        <Figure
          label="Commission on paid"
          value={formatCents(metrics.commissionCents)}
          series={revenueSeries}
        />
        <Figure
          label="Available to request"
          value={formatCents(metrics.availableToRequestCents)}
          sub={metrics.availableToRequestCents >= 5_000 ? "Ready for payout" : "R50 minimum"}
        />
      </div>

      {/* CHARTS */}
      <Band title="Attributed revenue" sub="Last 30 days, paid orders only" bodyClass="px-3 py-4">
        <RevenueBandChart data={metrics.byDay} hasPrevious={false} />
      </Band>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Band title="From visit to delivery" sub="How far your referrals go" className="lg:col-span-5" bodyClass="px-3 py-4">
          <FunnelChart steps={metrics.funnel} />
        </Band>
        <Band title="Next payout" sub="R50 minimum" className="lg:col-span-4" bodyClass="flex items-center justify-center py-2">
          <SolidArcGauge
            label="Ready"
            value={metrics.availableToRequestCents}
            max={payoutGoalCents}
            display={formatCents(metrics.availableToRequestCents)}
          />
        </Band>
        <Band title="Order mix" sub="Paid versus awaiting" className="lg:col-span-3" bodyClass="flex items-center justify-center py-2">
          {metrics.paidOrders + metrics.waitingOrders > 0 ? (
            <OrdersDonut slices={donutSlices} />
          ) : (
            <p className="py-8 text-xs text-ink/55">No orders yet</p>
          )}
        </Band>
      </div>

      {/* MONEY */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <Band title="Request a payout" sub="Reviewed and approved by the desk" bodyClass="p-5">
            <div className="grid grid-cols-2 gap-2">
              {(["store_credit", "bank"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMethod(option)}
                  aria-pressed={method === option}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                    method === option
                      ? "border-ink bg-bone/70 font-semibold text-ink ring-1 ring-ink"
                      : "border-black/12 text-ink/70 hover:border-black/30"
                  }`}
                >
                  {option === "store_credit" ? "Store credit (+10%)" : "Bank transfer"}
                </button>
              ))}
            </div>

            <div className="mt-4 flex h-11 items-center overflow-hidden rounded-xl border border-black/15 bg-white">
              <button
                type="button"
                onClick={() => setAmountRands((v) => Math.max(50, v - 50))}
                aria-label="Decrease amount"
                className="grid h-full w-11 shrink-0 place-items-center border-r border-black/10 text-ink/60 hover:bg-bone"
              >
                −
              </button>
              <span className="pl-3 text-sm text-ink/50">R</span>
              <input
                inputMode="decimal"
                value={amountRands}
                onChange={(event) =>
                  setAmountRands(Math.max(0, Number(event.target.value.replace(/[^\d]/g, "")) || 0))
                }
                className="tabular min-w-0 flex-1 bg-transparent px-2 text-sm font-medium text-ink outline-none"
              />
              <button
                type="button"
                onClick={() => setAmountRands((v) => Math.min(Math.max(50, maxRands), v + 50))}
                aria-label="Increase amount"
                className="grid h-full w-11 shrink-0 place-items-center border-l border-black/10 text-ink/60 hover:bg-bone"
              >
                +
              </button>
            </div>

            <p className="mt-3 text-xs leading-5 text-ink/65">
              {method === "store_credit"
                ? `R${amountRands} becomes R${amountRands + bonusRands} of store credit on your shopper account.`
                : "Settles in ZAR to the account saved here once approved."}
            </p>

            {method === "bank" && !bankSummary ? (
              <p className="mt-3 rounded-xl bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
                Save your bank details first.
              </p>
            ) : null}

            <button
              type="button"
              disabled={!canPayout || busy !== "" || !onRequestPayout}
              onClick={() =>
                onRequestPayout &&
                run("payout", () => onRequestPayout(amountRands, method), "Payout request submitted.")
              }
              className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-ember px-4 text-sm font-semibold text-white transition hover:bg-[#A33509] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busy === "payout" ? "Submitting…" : "Submit payout request"}
            </button>
          </Band>

          <Band title="Payout requests" sub={`${metrics.payouts.length} total`} bodyClass="px-5 py-1">
            {metrics.payouts.length === 0 ? (
              <div className="py-4">
                <Empty title="No requests yet" body="Request a payout once your balance reaches R50." />
              </div>
            ) : (
              <ul className="divide-y divide-black/[0.07]">
                {metrics.payouts.map((payout) => (
                  <li key={payout._id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="tabular text-sm font-semibold text-ink">
                        {formatCents(payout.amountCents)}
                        <span className="ml-1.5 text-xs font-normal text-ink/60">
                          {payout.method === "store_credit" ? "Store credit" : "Bank"}
                        </span>
                      </p>
                      <p className="tabular text-[11px] text-ink/55">{formatShortDate(payout.createdAt)}</p>
                      {payout.reason ? (
                        <p className="mt-0.5 text-[11px] text-[#991B1B]">{payout.reason}</p>
                      ) : null}
                      {payout.proofUrl ? (
                        <a
                          href={payout.proofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 inline-block text-[11px] font-medium text-ink underline"
                        >
                          Proof
                        </a>
                      ) : null}
                    </div>
                    <Pill tone={payout.status === "paid" ? "ok" : payout.status === "requested" ? "wait" : "off"}>
                      {payout.status === "paid" ? "Paid" : payout.status === "requested" ? "Requested" : "Declined"}
                    </Pill>
                  </li>
                ))}
              </ul>
            )}
          </Band>
        </div>

        {/* SETTINGS RAIL: compact rows, forms open inline */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
            <div className="border-b border-black/[0.08] px-5 py-3.5">
              <h2 className="font-serif text-base tracking-tight text-ink">Agreement</h2>
            </div>
            <div className="divide-y divide-black/[0.07]">
              <Row
                title="Signed by"
                value={agreement?.signatureText ?? "—"}
                detail={agreement ? `${agreement.version} · ${formatDateTime(agreement.signedAt)}` : undefined}
                action={agreementOpen ? "Hide" : "View"}
                onAction={() => setAgreementOpen((v) => !v)}
              />
              {agreementOpen && agreement ? (
                <div className="space-y-3 px-5 py-4">
                  <p className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[11px] leading-5 text-[#92400E]">
                    {LEGAL_REVIEW_NOTICE}
                  </p>
                  <div className="max-h-72 overflow-y-auto rounded-xl bg-[#F8F7F4] p-3.5">
                    <p className="whitespace-pre-line text-[11.5px] leading-5 text-ink/75">
                      {agreement.documentText ?? "The signed text is stored on your record."}
                    </p>
                  </div>
                  <dl className="grid grid-cols-2 gap-2 text-[11.5px]">
                    <div>
                      <dt className="text-ink/50">Email</dt>
                      <dd className="truncate font-medium text-ink">{agreement.email ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-ink/50">IP</dt>
                      <dd className="tabular font-medium text-ink">{agreement.ip}</dd>
                    </div>
                  </dl>
                  <p className="break-all font-mono text-[10px] text-ink/45">
                    SHA-256: {agreement.documentHash}
                  </p>
                </div>
              ) : null}

              <Row
                title="Bank account"
                value={bankSummary ? bankSummary.maskedAccount : "Not on file"}
                detail={bankSummary ? `${bankSummary.bankName} · ${bankSummary.accountName}` : "Needed for EFT payouts"}
                action={bankOpen ? "Cancel" : bankSummary ? "Change" : "Add"}
                onAction={() => setBankOpen((v) => !v)}
              />
              {bankOpen && onSaveBank ? (
                <form
                  className="space-y-3 px-5 py-4"
                  action={(formData) => run("bank", () => onSaveBank(formData), "Bank details saved.")}
                >
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-ink/70">Account holder</span>
                    <input
                      name="accountName"
                      required
                      value={accountName}
                      onChange={(event) => setAccountName(event.target.value)}
                      className={FIELD}
                    />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-ink/70">Bank</span>
                      <input
                        name="bankName"
                        required
                        defaultValue={bankSummary?.bankName ?? ""}
                        placeholder="FNB, Capitec…"
                        className={FIELD}
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-ink/70">Branch code</span>
                      <input
                        name="branchCode"
                        required
                        defaultValue={bankSummary?.branchCode ?? ""}
                        placeholder="250655"
                        className={`${FIELD} tabular`}
                      />
                    </label>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-medium text-ink/70">Account number</span>
                    <input
                      name="accountNumber"
                      required
                      placeholder="Full account number"
                      className={`${FIELD} tabular`}
                    />
                  </label>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-black/12 px-3 py-2.5 text-xs">
                    <input
                      type="checkbox"
                      name="ownAccount"
                      checked={ownAccount}
                      onChange={(event) => setOwnAccount(event.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#0E0E0E]"
                    />
                    <span className="text-ink/85">This account is mine, or I am authorised to use it.</span>
                  </label>
                  {holderDiffers ? (
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5 text-xs">
                      <input
                        type="checkbox"
                        name="differentHolderConfirmed"
                        checked={differentHolder}
                        onChange={(event) => setDifferentHolder(event.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#0E0E0E]"
                      />
                      <span className="text-[#92400E]">
                        Holder differs from my signed name. I am authorised to use this account.
                      </span>
                    </label>
                  ) : null}
                  <button
                    type="submit"
                    disabled={busy !== "" || !ownAccount || (holderDiffers && !differentHolder)}
                    className={PRIMARY}
                  >
                    {busy === "bank" ? "Saving…" : "Save bank details"}
                  </button>
                </form>
              ) : null}

              <Row
                title="Payout preference"
                value={method === "store_credit" ? "Store credit (+10%)" : "Bank transfer"}
                detail="Set during onboarding"
              />
              <Row
                title="Your rate"
                value={`${affiliate.commissionPercent}% commission · ${affiliate.discountPercent}% buyer discount`}
                detail="Set by One Body Temple"
              />
            </div>
          </section>

          <Band title="Top pieces" sub="What your referrals buy" bodyClass="px-5 py-1">
            {metrics.topProducts.length === 0 ? (
              <div className="py-4">
                <Empty title="No attributed orders" body="Share your link and the first sale appears here." />
              </div>
            ) : (
              <ul className="divide-y divide-black/[0.07]">
                {metrics.topProducts.map((product) => (
                  <li key={product.slug} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{product.name}</p>
                      <p className="tabular text-[11px] text-ink/55">
                        {product.units} {product.units === 1 ? "piece" : "pieces"}
                      </p>
                    </div>
                    <p className="tabular shrink-0 text-sm font-semibold text-ink">{formatCents(product.cents)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Band>
        </div>
      </div>

      {/* LEDGER */}
      <Band title="Commission ledger" sub="Every credit and payout, newest first" bodyClass="px-5 py-1">
        {metrics.ledger.length === 0 ? (
          <div className="py-4">
            <Empty title="Nothing earned yet" body="Commission lands here once a referred order is paid." />
          </div>
        ) : (
          <ul className="divide-y divide-black/[0.07]">
            {metrics.ledger.slice(0, 20).map((entry) => (
              <li key={entry._id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm text-ink">{entry.note ?? entry.type}</p>
                  <p className="tabular text-[11px] text-ink/55">{formatShortDate(entry.createdAt)}</p>
                </div>
                <div className="tabular shrink-0 text-right">
                  <p
                    className={
                      entry.amountCents >= 0
                        ? "text-sm font-semibold text-[#166534]"
                        : "text-sm font-semibold text-ink"
                    }
                  >
                    {entry.amountCents >= 0
                      ? `+${formatCents(entry.amountCents)}`
                      : formatCents(entry.amountCents)}
                  </p>
                  <p className="text-[11px] text-ink/55">{formatCents(entry.balanceCents)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Band>

      {/* ORDERS */}
      <Band title="Recent attributed orders" sub="Buyer details are never shown" bodyClass="p-5">
        {metrics.recentOrders.length === 0 ? (
          <Empty
            title="Nothing attributed yet"
            body="When someone buys with your code and the payment clears, the order lands here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse">
              <thead>
                <tr className="border-b border-black/[0.08]">
                  <th scope="col" className="pb-2.5 text-left text-[11px] font-semibold text-ink/55">Order</th>
                  <th scope="col" className="pb-2.5 text-left text-[11px] font-semibold text-ink/55">Date</th>
                  <th scope="col" className="pb-2.5 text-right text-[11px] font-semibold text-ink/55">Pieces</th>
                  <th scope="col" className="pb-2.5 text-right text-[11px] font-semibold text-ink/55">Value</th>
                  <th scope="col" className="pb-2.5 text-right text-[11px] font-semibold text-ink/55">Commission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.07]">
                {metrics.recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="py-3 font-mono text-[13px] font-semibold text-ink">{order.reference ?? "Order"}</td>
                    <td className="tabular py-3 text-xs text-ink/60">{formatShortDate(order.createdAt)}</td>
                    <td className="tabular py-3 text-right text-[13px] text-ink">{order.units}</td>
                    <td className="tabular py-3 text-right text-[13px] font-semibold text-ink">
                      {formatCents(order.cents)}
                    </td>
                    <td className="tabular py-3 text-right text-[13px] font-semibold text-[#166534]">
                      +{formatCents(order.commissionCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Band>
    </div>
  );
}
