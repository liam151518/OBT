import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BackLink,
  CopyButton,
  DeskNumber,
  SelectMenu,
  StatStrip,
  StatusPill,
} from "@/components/desk/ui/primitives";
import { formatCents, formatDateTime, formatRelativeTime, formatShortDate } from "@/lib/format";
import { staffClient } from "@/lib/session";

export const dynamic = "force-dynamic";

const FIELD =
  "h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 text-[13px] text-[#161616] outline-none focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20";

export default async function AffiliateDetail({ params }: { params: Promise<{ id: string }> }) {
  const secret = await staffClient();
  const { id } = await params;
  const data = await fetchQuery(api.desk.getAffiliateDetail, {
    secret,
    id: id as Id<"affiliates">,
  });

  if (!data) {
    return (
      <main className="space-y-4">
        <BackLink href="/admin/affiliates" label="Affiliates" />
        <p className="text-sm text-[#5C5C5C]">Partner not found.</p>
      </main>
    );
  }

  async function saveRates(formData: FormData) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.updateAffiliate, {
      secret: s,
      id: id as Id<"affiliates">,
      name: String(formData.get("name") ?? ""),
      code: String(formData.get("code") ?? ""),
      discountPercent: Number(formData.get("discountPercent") ?? 10),
      commissionPercent: Number(formData.get("commissionPercent") ?? 10),
      notes: String(formData.get("notes") ?? "") || undefined,
      status: formData.get("status") === "paused" ? "paused" : "active",
    });
    revalidatePath(`/admin/affiliates/${id}`);
    revalidatePath("/admin/affiliates");
  }

  const { affiliate, customer, performance, tickets, payouts, ledger, topProducts, agreement } = data;
  const openTickets = tickets.filter((t) => t.status !== "closed").length;

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <BackLink href="/admin/affiliates" label="Affiliates" />
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <h1 className="font-serif text-[28px] leading-tight tracking-tight text-[#161616]">
              {affiliate.name}
            </h1>
            <span className="rounded-[6px] bg-[#F4F4F1] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#161616]">
              {affiliate.code}
            </span>
            <CopyButton text={affiliate.code} label="Copy code" />
            <StatusPill status={affiliate.status} />
          </div>
          <p className="text-[12.5px] text-[#5C5C5C]">
            {affiliate.email}
            {customer ? (
              <>
                {" · "}
                <Link
                  href={`/admin/customers/${customer._id}`}
                  className="font-medium text-[#161616] underline"
                >
                  Open customer
                </Link>
              </>
            ) : (
              " · No linked customer account"
            )}
          </p>
        </div>
      </div>

      <StatStrip
        columns={6}
        cells={[
          {
            label: "Paid orders",
            value: String(performance.paidOrders),
            sub: `${performance.waitingOrders} awaiting`,
          },
          { label: "Referred visits", value: String(performance.referredVisits) },
          {
            label: "Conversion",
            value: performance.conversionPct === null ? "—" : `${performance.conversionPct}%`,
          },
          { label: "Attributed revenue", value: formatCents(performance.attributedRevenueCents) },
          { label: "Lifetime earned", value: formatCents(performance.lifetimeEarnedCents) },
          { label: "Owed balance", value: formatCents(performance.commissionOwedCents) },
        ]}
      />

      <div className="grid items-start gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardHeader>
            <CardTitle>Rates and details</CardTitle>
            <span className="text-[12px] text-[#5C5C5C]">Changes save immediately</span>
          </CardHeader>
          <CardContent>
            <form action={saveRates} className="space-y-3 text-[13px]">
              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Partner name</span>
                <input name="name" required defaultValue={affiliate.name} className={FIELD} />
              </label>

              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Checkout code</span>
                <input
                  name="code"
                  required
                  defaultValue={affiliate.code}
                  className={`${FIELD} font-mono uppercase`}
                />
                <span className="block text-[11.5px] text-[#6E6E6E]">
                  3 to 24 characters. Buyers type this at checkout.
                </span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="block text-[12px] font-medium text-[#5C5C5C]">Buyer discount</span>
                  <DeskNumber
                    name="discountPercent"
                    defaultValue={affiliate.discountPercent}
                    min={1}
                    max={50}
                    suffix="%"
                  />
                </div>
                <div className="space-y-1">
                  <span className="block text-[12px] font-medium text-[#5C5C5C]">Commission</span>
                  <DeskNumber
                    name="commissionPercent"
                    defaultValue={affiliate.commissionPercent}
                    min={1}
                    max={50}
                    suffix="%"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[12px] font-medium text-[#5C5C5C]">Status</span>
                <SelectMenu
                  name="status"
                  defaultValue={affiliate.status}
                  options={[
                    { value: "active", label: "Active" },
                    { value: "paused", label: "Paused" },
                  ]}
                />
              </div>

              <label className="block space-y-1">
                <span className="text-[12px] font-medium text-[#5C5C5C]">Notes</span>
                <input
                  name="notes"
                  defaultValue={affiliate.notes ?? ""}
                  placeholder="Run club, gym, ambassador…"
                  className={FIELD}
                />
              </label>

              <button
                type="submit"
                className="h-9 w-full rounded-[8px] bg-[#161616] text-[13px] font-medium text-white hover:bg-black"
              >
                Save changes
              </button>
              <p className="text-[11.5px] text-[#6E6E6E]">
                Ledger, agreement, payouts, and bank details are never changed by an edit.
              </p>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-5 xl:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Support history</CardTitle>
              <span className="tabular text-[12px] text-[#5C5C5C]">
                {tickets.length} {tickets.length === 1 ? "thread" : "threads"} · {openTickets} open
              </span>
            </CardHeader>
            <CardContent>
              {tickets.length === 0 ? (
                <p className="py-4 text-[13px] text-[#6E6E6E]">
                  No partner support threads yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E4E4E0]">
                  {tickets.map((ticket) => (
                    <Link
                      key={ticket._id}
                      href={`/admin/support/${ticket._id}`}
                      className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:bg-[#FAFAF8]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-[#161616]">
                          {ticket.subject}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-[12px] text-[#5C5C5C]">
                          {ticket.preview}
                        </p>
                        <p className="tabular mt-0.5 text-[11.5px] text-[#6E6E6E]">
                          Opened {formatShortDate(ticket.createdAt)} · {ticket.messageCount}{" "}
                          {ticket.messageCount === 1 ? "message" : "messages"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <StatusPill status={ticket.status} />
                        <span className="tabular text-[11.5px] text-[#6E6E6E]">
                          {formatRelativeTime(ticket.updatedAt)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Payouts</CardTitle>
              <span className="tabular text-[12px] text-[#5C5C5C]">{payouts.length} total</span>
            </CardHeader>
            <CardContent>
              {payouts.length === 0 ? (
                <p className="py-4 text-[13px] text-[#6E6E6E]">No payout requests yet.</p>
              ) : (
                <div className="divide-y divide-[#E4E4E0]">
                  {payouts.map((payout) => (
                    <div
                      key={payout._id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="tabular text-[13px] font-semibold text-[#161616]">
                          {formatCents(payout.amountCents)}
                          <span className="ml-1.5 font-normal text-[#5C5C5C]">
                            {payout.method === "store_credit" ? "Store credit" : "Bank"}
                          </span>
                        </p>
                        <p className="tabular text-[11.5px] text-[#6E6E6E]">
                          Requested {formatDateTime(payout.createdAt)}
                        </p>
                        {payout.reason ? (
                          <p className="mt-0.5 text-[11.5px] text-[#991B1B]">{payout.reason}</p>
                        ) : null}
                      </div>
                      <StatusPill status={payout.status} />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader>
            <CardTitle>Commission ledger</CardTitle>
            <span className="tabular text-[12px] text-[#5C5C5C]">{ledger.length} entries</span>
          </CardHeader>
          <CardContent>
            {ledger.length === 0 ? (
              <p className="py-4 text-[13px] text-[#6E6E6E]">Nothing earned yet.</p>
            ) : (
              <div className="divide-y divide-[#E4E4E0]">
                {ledger.map((entry) => (
                  <div
                    key={entry._id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] text-[#161616]">{entry.note ?? entry.type}</p>
                      <p className="tabular text-[11.5px] text-[#6E6E6E]">
                        {formatShortDate(entry.createdAt)}
                      </p>
                    </div>
                    <div className="tabular text-right">
                      <p
                        className={
                          entry.amountCents >= 0
                            ? "text-[13px] font-semibold text-[#166534]"
                            : "text-[13px] font-semibold text-[#161616]"
                        }
                      >
                        {entry.amountCents >= 0
                          ? `+${formatCents(entry.amountCents)}`
                          : formatCents(entry.amountCents)}
                      </p>
                      <p className="text-[11px] text-[#6E6E6E]">
                        Balance {formatCents(entry.balanceCents)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5 xl:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Top pieces</CardTitle>
            </CardHeader>
            <CardContent>
              {topProducts.length === 0 ? (
                <p className="py-4 text-[13px] text-[#6E6E6E]">No attributed orders yet.</p>
              ) : (
                <div className="divide-y divide-[#E4E4E0]">
                  {topProducts.map((product) => (
                    <div
                      key={product.slug}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-[#161616]">
                          {product.name}
                        </p>
                        <p className="tabular text-[11.5px] text-[#6E6E6E]">
                          {product.units} {product.units === 1 ? "piece" : "pieces"}
                        </p>
                      </div>
                      <p className="tabular shrink-0 text-[13px] font-semibold text-[#161616]">
                        {formatCents(product.cents)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Agreement</CardTitle>
              <StatusPill
                status={agreement ? "active" : "pending"}
                label={agreement ? "Signed" : "Unsigned"}
              />
            </CardHeader>
            <CardContent>
              {agreement ? (
                <dl className="space-y-2.5 text-[12.5px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#5C5C5C]">Signed by</dt>
                    <dd className="font-medium text-[#161616]">{agreement.signedName}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#5C5C5C]">Signed on</dt>
                    <dd className="tabular font-medium text-[#161616]">
                      {formatDateTime(agreement.signedAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#5C5C5C]">Version</dt>
                    <dd className="font-medium text-[#161616]">{agreement.version}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#5C5C5C]">Email confirmed</dt>
                    <dd className="truncate font-medium text-[#161616]">{agreement.email ?? "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#5C5C5C]">IP</dt>
                    <dd className="tabular font-medium text-[#161616]">{agreement.ip}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#5C5C5C]">Bank details</dt>
                    <dd className="font-medium text-[#161616]">
                      {data.bankDetailsOnFile ? data.bankMasked : "Not on file"}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="py-2 text-[13px] text-[#6E6E6E]">
                  This partner has not signed the agreement yet.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
