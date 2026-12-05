"use client";

import { useState } from "react";
import type { AccountPartnerMetrics } from "@/components/account/types";
import { FunnelChart, RevenueBandChart } from "@/components/ui/charts";
import { formatCents, formatDateTime, formatShortDate } from "@/lib/format";
import { AGREEMENT_HASH, AGREEMENT_TEXT, AGREEMENT_VERSION } from "@/lib/partner-agreement";

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-black/[0.09] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
      <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink/50">{label}</p>
      <p className="tabular mt-1 font-serif text-2xl tracking-tight text-ink">{value}</p>
      {sub ? <p className="mt-0.5 text-[11.5px] text-ink/55">{sub}</p> : null}
    </div>
  );
}

function Panel({
  title,
  sub,
  right,
  children,
}: {
  title: string;
  sub?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.08] px-5 py-4">
        <div>
          <h2 className="font-serif text-lg tracking-tight text-ink">{title}</h2>
          {sub ? <p className="text-xs text-ink/60">{sub}</p> : null}
        </div>
        {right}
      </div>
      <div className="p-5">{children}</div>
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
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ring-1 ring-inset ${cls}`}>
      {children}
    </span>
  );
}

const FIELD =
  "h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/10";

export function PartnerRoom({
  metrics,
  onSignAgreement,
  onSaveBank,
  onRequestPayout,
}: {
  metrics: AccountPartnerMetrics;
  onSignAgreement?: (formData: FormData) => Promise<void>;
  onSaveBank?: (formData: FormData) => Promise<void>;
  onRequestPayout?: (amountRands: number, method: "store_credit" | "bank") => Promise<void>;
}) {
  const { affiliate, agreement, bankSummary } = metrics;
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<"" | "sign" | "bank" | "payout">("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [bankOpen, setBankOpen] = useState(false);
  const [confirmBank, setConfirmBank] = useState(false);
  const [method, setMethod] = useState<"store_credit" | "bank">("store_credit");
  const [amountRands, setAmountRands] = useState(
    Math.max(50, Math.floor(metrics.availableToRequestCents / 100)),
  );

  const shareUrl = `https://onebodytemple.co.za/shop?ref=${affiliate.code}`;
  const conversionPct =
    metrics.referredVisits > 0 ? Math.round((metrics.paidOrders / metrics.referredVisits) * 100) : null;
  const bonusRands = method === "store_credit" ? Math.round(amountRands * 0.1) : 0;
  const maxRands = Math.floor(metrics.availableToRequestCents / 100);
  const canPayout =
    metrics.agreementSigned &&
    metrics.availableToRequestCents >= 5_000 &&
    (method === "store_credit" || Boolean(bankSummary));

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }

  async function run(kind: "sign" | "bank" | "payout", task: () => Promise<void>, ok: string) {
    setBusy(kind);
    setError("");
    setNotice("");
    try {
      await task();
      setNotice(ok);
      if (kind === "bank") {
        setConfirmBank(false);
        setBankOpen(false);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That did not save");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">Partner</h1>
        <p className="mt-1 text-sm text-ink/65">
          Your code, what it earns, and where the money goes. Everything is on this page.
        </p>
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

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Referred visits"
          value={String(metrics.referredVisits)}
          sub={conversionPct === null ? "No visits yet" : `${conversionPct}% became paid orders`}
        />
        <Stat label="Paid orders" value={String(metrics.paidOrders)} sub={`${metrics.waitingOrders} awaiting payment`} />
        <Stat
          label="Commission on paid"
          value={formatCents(metrics.commissionCents)}
          sub={`${affiliate.commissionPercent}% of attributed revenue`}
        />
        <Stat label="Pending payout" value={formatCents(metrics.pendingPayoutCents)} sub="awaiting desk approval" />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Panel title="Attributed revenue" sub="Last 30 days of paid orders using your code.">
            <RevenueBandChart data={metrics.byDay} hasPrevious={false} />
          </Panel>
        </div>
        <div className="lg:col-span-5">
          <Panel title="From visit to delivery" sub="How far the people you refer go.">
            <FunnelChart steps={metrics.funnel} />
          </Panel>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <Panel
            title="Partner agreement"
            sub={`Version ${AGREEMENT_VERSION}`}
            right={agreement ? <Pill tone="ok">Signed</Pill> : <Pill tone="wait">Signature required</Pill>}
          >
            <p className="rounded-xl bg-[#F8F7F4] p-3.5 text-xs leading-6 text-ink/70">{AGREEMENT_TEXT}</p>
            <p className="mt-2 break-all font-mono text-[10.5px] text-ink/45">SHA-256: {AGREEMENT_HASH}</p>

            {agreement ? (
              <div className="mt-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-[13px] text-[#166534]">
                Signed by <strong>{agreement.signedName}</strong> on {formatDateTime(agreement.signedAt)}
              </div>
            ) : onSignAgreement ? (
              <form
                className="mt-4 space-y-3"
                action={(formData) =>
                  run("sign", () => onSignAgreement(formData), "Agreement signed.")
                }
              >
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink/70">Type your full legal name</span>
                  <input name="signedName" required minLength={2} className={FIELD} placeholder="Full legal name" />
                </label>
                <button
                  type="submit"
                  disabled={busy !== ""}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-black disabled:opacity-45 sm:w-auto"
                >
                  {busy === "sign" ? "Signing…" : "Sign agreement"}
                </button>
              </form>
            ) : null}
          </Panel>

          <Panel
            title="Bank details"
            sub={bankSummary ? bankSummary.maskedAccount : "Not on file"}
            right={bankSummary ? <Pill tone="ok">Saved</Pill> : <Pill tone="off">Empty</Pill>}
          >
            {bankSummary && !bankOpen ? (
              <div className="space-y-3">
                <dl className="grid grid-cols-2 gap-3 rounded-xl bg-[#F8F7F4] p-3.5 text-xs">
                  <div>
                    <dt className="text-ink/50">Account holder</dt>
                    <dd className="mt-0.5 font-medium text-ink">{bankSummary.accountName}</dd>
                  </div>
                  <div>
                    <dt className="text-ink/50">Bank</dt>
                    <dd className="mt-0.5 font-medium text-ink">{bankSummary.bankName}</dd>
                  </div>
                  <div>
                    <dt className="text-ink/50">Account</dt>
                    <dd className="tabular mt-0.5 font-medium text-ink">{bankSummary.maskedAccount}</dd>
                  </div>
                  <div>
                    <dt className="text-ink/50">Branch code</dt>
                    <dd className="tabular mt-0.5 font-medium text-ink">{bankSummary.branchCode}</dd>
                  </div>
                </dl>
                <p className="text-[11.5px] text-ink/55">
                  Updated {formatShortDate(bankSummary.updatedAt)}. The desk never sees your full account number.
                </p>
                <button
                  type="button"
                  onClick={() => setBankOpen(true)}
                  className="inline-flex h-10 items-center rounded-xl border border-black/15 px-4 text-xs font-semibold text-ink transition hover:bg-bone"
                >
                  Change bank details
                </button>
              </div>
            ) : onSaveBank ? (
              <form
                className="space-y-3"
                action={(formData) => {
                  if (!confirmBank && bankSummary) {
                    setConfirmBank(true);
                    return;
                  }
                  return run("bank", () => onSaveBank(formData), "Bank details saved.");
                }}
              >
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink/70">Account holder</span>
                  <input
                    name="accountName"
                    required
                    defaultValue={bankSummary?.accountName ?? affiliate.name}
                    className={FIELD}
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-ink/70">Bank name</span>
                    <input
                      name="bankName"
                      required
                      defaultValue={bankSummary?.bankName ?? ""}
                      placeholder="FNB, Capitec, Standard Bank…"
                      className={FIELD}
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-ink/70">Branch code</span>
                    <input
                      name="branchCode"
                      required
                      defaultValue={bankSummary?.branchCode ?? ""}
                      placeholder="250655"
                      className={FIELD}
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-ink/70">
                    Account number {bankSummary ? `(currently ${bankSummary.maskedAccount})` : ""}
                  </span>
                  <input
                    name="accountNumber"
                    required
                    placeholder="Enter the full account number"
                    className={`${FIELD} tabular`}
                  />
                </label>

                {confirmBank ? (
                  <p className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
                    This replaces where your payouts go. Press Save again to confirm.
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={busy !== ""}
                    className="inline-flex h-11 items-center rounded-xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-black disabled:opacity-45"
                  >
                    {busy === "bank" ? "Saving…" : confirmBank ? "Confirm and save" : "Save bank details"}
                  </button>
                  {bankSummary ? (
                    <button
                      type="button"
                      onClick={() => {
                        setBankOpen(false);
                        setConfirmBank(false);
                      }}
                      className="inline-flex h-11 items-center rounded-xl px-3 text-xs font-semibold text-ink/60 hover:bg-bone"
                    >
                      Cancel
                    </button>
                  ) : null}
                </div>
              </form>
            ) : null}
          </Panel>
        </div>

        <div className="space-y-6 lg:col-span-6">
          <Panel title="Request a payout" sub="Minimum R50. The desk approves each request.">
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

            <label className="mt-4 block space-y-1">
              <span className="text-xs font-medium text-ink/70">Amount</span>
              <div className="flex h-11 items-center overflow-hidden rounded-xl border border-black/15 bg-white">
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
            </label>

            <p className="mt-3 text-xs leading-5 text-ink/65">
              {method === "store_credit"
                ? `R${amountRands} becomes R${amountRands + bonusRands} of store credit on your shopper account.`
                : "Bank payouts settle in ZAR to the account saved here once the desk approves."}
            </p>

            {!metrics.agreementSigned ? (
              <p className="mt-3 rounded-xl bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E]">
                Sign the partner agreement first.
              </p>
            ) : method === "bank" && !bankSummary ? (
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
            <p className="mt-2 text-[11.5px] text-ink/55">
              Available to request: {formatCents(metrics.availableToRequestCents)}. Payouts are approved by the
              desk, then sent to the account above.
            </p>
          </Panel>

          <Panel title="Payout requests" sub={`${metrics.payouts.length} total`}>
            {metrics.payouts.length === 0 ? (
              <p className="text-sm text-ink/60">No payout requests yet.</p>
            ) : (
              <ul className="divide-y divide-black/[0.07]">
                {metrics.payouts.map((payout) => (
                  <li key={payout._id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="tabular text-sm font-semibold text-ink">
                        {formatCents(payout.amountCents)}
                        <span className="ml-1.5 font-normal text-ink/60">
                          {payout.method === "store_credit" ? "Store credit" : "Bank"}
                        </span>
                      </p>
                      <p className="tabular text-[11.5px] text-ink/55">Requested {formatDateTime(payout.createdAt)}</p>
                      {payout.reason ? <p className="mt-0.5 text-[11.5px] text-[#991B1B]">{payout.reason}</p> : null}
                      {payout.proofUrl ? (
                        <a
                          href={payout.proofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 inline-block text-[11.5px] font-medium text-ink underline"
                        >
                          View proof of payment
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
          </Panel>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Panel title="Top pieces" sub="What your referrals buy.">
            {metrics.topProducts.length === 0 ? (
              <p className="text-sm text-ink/60">No attributed orders yet. Share your link to start.</p>
            ) : (
              <ul className="divide-y divide-black/[0.07]">
                {metrics.topProducts.map((product) => (
                  <li key={product.slug} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{product.name}</p>
                      <p className="tabular text-xs text-ink/60">
                        {product.units} {product.units === 1 ? "piece" : "pieces"}
                      </p>
                    </div>
                    <p className="tabular shrink-0 font-serif text-base text-ink">{formatCents(product.cents)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="lg:col-span-7">
          <Panel title="Commission ledger" sub="Every credit and payout, in order.">
            {metrics.ledger.length === 0 ? (
              <p className="text-sm text-ink/60">Nothing earned yet.</p>
            ) : (
              <ul className="divide-y divide-black/[0.07]">
                {metrics.ledger.slice(0, 20).map((entry) => (
                  <li key={entry._id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{entry.note ?? entry.type}</p>
                      <p className="tabular text-[11.5px] text-ink/55">{formatShortDate(entry.createdAt)}</p>
                    </div>
                    <div className="tabular text-right">
                      <p className={entry.amountCents >= 0 ? "text-sm font-semibold text-[#166534]" : "text-sm font-semibold text-ink"}>
                        {entry.amountCents >= 0 ? `+${formatCents(entry.amountCents)}` : formatCents(entry.amountCents)}
                      </p>
                      <p className="text-[11px] text-ink/55">Balance {formatCents(entry.balanceCents)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <Panel title="Recent attributed orders" sub="Buyer details are never shown.">
        {metrics.recentOrders.length === 0 ? (
          <p className="text-sm text-ink/60">
            When someone buys with your code and the payment clears, the order lands here.
          </p>
        ) : (
          <ul className="divide-y divide-black/[0.07]">
            {metrics.recentOrders.map((order) => (
              <li key={order._id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="font-mono text-[13px] font-semibold text-ink">{order.reference ?? "Order"}</p>
                  <p className="tabular text-xs text-ink/60">
                    {formatShortDate(order.createdAt)} · {order.units} {order.units === 1 ? "piece" : "pieces"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="tabular font-serif text-base text-ink">{formatCents(order.cents)}</p>
                  <p className="tabular text-[11px] text-[#166534]">+{formatCents(order.commissionCents)} commission</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
