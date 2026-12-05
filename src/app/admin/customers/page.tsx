import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Card } from "@/components/ui/card";
import { LoyaltyBadge, StatStrip, StatusPill } from "@/components/desk/ui/primitives";
import { formatCents, formatRelativeTime } from "@/lib/format";
import { staffClient } from "@/lib/session";
import { syncAllClerkCustomers } from "@/lib/sync-customer";
import { CustomersFilterBar } from "./customers-filter";
import { PartnerLinkButton } from "./partner-link-modal";

export const dynamic = "force-dynamic";

const GRID =
  "grid items-center gap-3 grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1.6fr)_72px_104px_112px_minmax(0,1fr)_auto]";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; newsletter?: string; campaign?: string; sort?: string; partner?: string }>;
}) {
  const secret = await staffClient();
  await syncAllClerkCustomers(secret).catch(() => null);
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const newsletter = sp.newsletter ?? "all";
  const campaign = sp.campaign ?? "all";
  const sort = sp.sort ?? "recent";
  const partner = sp.partner ?? "all";

  const rows = await fetchQuery(api.desk.listCustomers, { secret });

  async function linkPartner(formData: FormData) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.linkCustomerToAffiliate, {
      secret: s,
      customerId: String(formData.get("customerId")) as Id<"customers">,
      code: String(formData.get("code") ?? ""),
      discountPercent: Number(formData.get("discountPercent") ?? 10),
      commissionPercent: Number(formData.get("commissionPercent") ?? 10),
    });
    revalidatePath("/admin/customers");
    revalidatePath("/admin/affiliates");
  }

  async function unlinkPartner(affiliateId: string) {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.unlinkCustomerFromAffiliate, {
      secret: s,
      affiliateId: affiliateId as Id<"affiliates">,
    });
    revalidatePath("/admin/customers");
    revalidatePath("/admin/affiliates");
  }

  const campaignOptions = Array.from(
    new Set(
      rows
        .map((r) => {
          const camp = (r.customer.campaign ?? {}) as { source?: string };
          return camp.source ?? "";
        })
        .filter(Boolean),
    ),
  );

  const filtered = rows.filter((row) => {
    if (newsletter === "opted_in" && !row.customer.newsletterOptIn) return false;
    if (newsletter === "opted_out" && row.customer.newsletterOptIn) return false;
    if (partner === "linked" && !row.affiliate) return false;
    if (partner === "unlinked" && row.affiliate) return false;
    if (campaign !== "all") {
      const camp = (row.customer.campaign ?? {}) as { source?: string };
      if ((camp.source ?? "") !== campaign) return false;
    }
    if (q) {
      const needle = q.toLowerCase();
      const hay = [row.customer.name, row.customer.email, row.customer.phone, row.affiliate?.code]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (sort === "spend_desc") return b.spendCents - a.spendCents;
    if (sort === "orders_desc") return b.paidOrders - a.paidOrders;
    if (sort === "newest") return b.customer.createdAt - a.customer.createdAt;
    return (b.lastPaidAt ?? b.customer.createdAt) - (a.lastPaidAt ?? a.customer.createdAt);
  });

  const withOrders = rows.filter((row) => row.paidOrders > 0).length;
  const totalSpendCents = rows.reduce((sum, row) => sum + row.spendCents, 0);
  const optedIn = rows.filter((row) => row.customer.newsletterOptIn).length;
  const linkedCount = rows.filter((row) => row.affiliate).length;

  return (
    <main className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[32px] leading-tight tracking-tight text-[#161616]">
          Customers
        </h1>
        <span className="tabular text-[12.5px] text-[#5C5C5C]">
          {filtered.length} of {rows.length} {rows.length === 1 ? "customer" : "customers"}
        </span>
      </header>

      <StatStrip
        columns={4}
        cells={[
          { label: "Total customers", value: String(rows.length), sub: `${withOrders} with a paid order` },
          { label: "Lifetime spend", value: formatCents(totalSpendCents) },
          { label: "Newsletter", value: String(optedIn), sub: "opted in" },
          { label: "Partners", value: String(linkedCount), sub: "linked to a code" },
        ]}
      />

      <CustomersFilterBar
        q={q}
        newsletter={newsletter}
        campaign={campaign}
        sort={sort}
        partner={partner}
        campaigns={campaignOptions}
      />

      <Card className="py-0">
        <div
          className={`${GRID} hidden border-b border-[#E4E4E0] bg-[#FAFAF8] px-4 py-2.5 text-[11.5px] font-semibold text-[#5C5C5C] lg:grid`}
        >
          <span>Customer</span>
          <span>Orders</span>
          <span>Spend</span>
          <span>Last activity</span>
          <span>Standing</span>
          <span className="text-right">Partner</span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-[#6E6E6E]">
            {rows.length === 0 ? "No customers yet." : "0 customers match this filter."}
          </div>
        ) : (
          <div className="divide-y divide-[#E4E4E0]">
            {filtered.map((row) => {
              const initials =
                row.customer.name
                  .split(/\s+/)
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase() || "OB";
              const lastActivity = row.lastPaidAt ?? row.customer.createdAt;
              const activityLabel = row.lastPaidAt ? "Paid" : "Joined";

              return (
                <div
                  key={row.customer._id}
                  className={`${GRID} bg-white px-4 py-3 text-[13px] transition-colors hover:bg-[#FAFAF8]`}
                >
                  <Link
                    href={`/admin/customers/${row.customer._id}`}
                    className="flex min-w-0 items-center gap-3"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F4F4F1] text-[11.5px] font-semibold text-[#161616] ring-1 ring-[#E4E4E0]">
                      {initials}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-[#161616]">
                        {row.customer.name}
                      </span>
                      <span className="block truncate text-[12px] text-[#5C5C5C]">
                        {row.customer.email}
                      </span>
                    </span>
                  </Link>

                  <span className="tabular hidden font-medium text-[#161616] lg:block">
                    {row.paidOrders}
                  </span>

                  <span className="tabular hidden font-semibold text-[#161616] lg:block">
                    {formatCents(row.spendCents)}
                  </span>

                  <span className="tabular hidden text-[12px] text-[#5C5C5C] lg:block">
                    {activityLabel} {formatRelativeTime(lastActivity)}
                  </span>

                  <div className="hidden flex-wrap items-center gap-1.5 lg:flex">
                    <LoyaltyBadge paidOrders={row.paidOrders} lastPaidAt={row.lastPaidAt} />
                    {row.customer.newsletterOptIn ? (
                      <StatusPill status="active" label="Newsletter" tone="info" />
                    ) : null}
                    {row.affiliate ? (
                      <StatusPill
                        status={row.affiliate.status}
                        label={`${row.affiliate.code} · ${row.affiliate.commissionPercent}%`}
                      />
                    ) : null}
                  </div>

                  <div className="flex justify-end">
                    <PartnerLinkButton
                      customer={{
                        customerId: String(row.customer._id),
                        name: row.customer.name,
                        email: row.customer.email,
                        affiliate: row.affiliate
                          ? {
                              _id: String(row.affiliate._id),
                              code: row.affiliate.code,
                              status: row.affiliate.status,
                              discountPercent: row.affiliate.discountPercent,
                              commissionPercent: row.affiliate.commissionPercent,
                            }
                          : null,
                      }}
                      onLink={linkPartner}
                      onUnlink={unlinkPartner}
                    />
                  </div>

                  <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 pl-11 text-[12px] text-[#5C5C5C] lg:hidden">
                    <span className="tabular">
                      {row.paidOrders} {row.paidOrders === 1 ? "order" : "orders"}
                    </span>
                    <span className="tabular font-semibold text-[#161616]">
                      {formatCents(row.spendCents)}
                    </span>
                    <span className="tabular">
                      {activityLabel} {formatRelativeTime(lastActivity)}
                    </span>
                    <LoyaltyBadge paidOrders={row.paidOrders} lastPaidAt={row.lastPaidAt} />
                    {row.customer.newsletterOptIn ? (
                      <StatusPill status="active" label="Newsletter" tone="info" />
                    ) : null}
                    {row.affiliate ? (
                      <StatusPill
                        status={row.affiliate.status}
                        label={`${row.affiliate.code} · ${row.affiliate.commissionPercent}%`}
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </main>
  );
}
