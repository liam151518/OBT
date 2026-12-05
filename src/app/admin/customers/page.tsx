import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../convex/_generated/api";
import { Card } from "@/components/ui/card";
import { LoyaltyBadge } from "@/components/desk/ui/primitives";
import { formatCents, formatRelativeTime } from "@/lib/format";
import { staffClient } from "@/lib/session";
import { syncAllClerkCustomers } from "@/lib/sync-customer";
import { CustomersFilterBar } from "./customers-filter";

export const dynamic = "force-dynamic";

const GRID =
  "grid items-center gap-3 grid-cols-[minmax(0,1fr)_88px_100px] sm:grid-cols-[minmax(0,1fr)_76px_112px_96px] md:grid-cols-[minmax(0,1fr)_76px_120px_108px_104px]";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; newsletter?: string; campaign?: string; sort?: string }>;
}) {
  const secret = await staffClient();
  await syncAllClerkCustomers(secret).catch(() => null);
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const newsletter = sp.newsletter ?? "all";
  const campaign = sp.campaign ?? "all";
  const sort = sp.sort ?? "recent";

  const rows = await fetchQuery(api.desk.listCustomers, { secret });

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
    if (campaign !== "all") {
      const camp = (row.customer.campaign ?? {}) as { source?: string };
      if ((camp.source ?? "") !== campaign) return false;
    }
    if (q) {
      const needle = q.toLowerCase();
      const hay = [row.customer.name, row.customer.email, row.customer.phone]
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
    return (b.lastPaidAt ?? b.customer.createdAt) - (a.lastPaidAt ?? a.customer.createdAt);
  });

  return (
    <main className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-[32px] leading-tight tracking-tight text-[#161616]">
          Customers
        </h1>
        <span className="tabular text-[12.5px] text-[#5C5C5C]">
          {filtered.length} {filtered.length === 1 ? "customer" : "customers"}
        </span>
      </header>

      <CustomersFilterBar
        q={q}
        newsletter={newsletter}
        campaign={campaign}
        sort={sort}
        campaigns={campaignOptions}
      />

      <Card className="py-0">
        <div className={`${GRID} border-b border-[#E4E4E0] bg-[#FAFAF8] px-4 py-2.5 text-[11.5px] font-semibold text-[#5C5C5C]`}>
          <span>Customer</span>
          <span className="hidden sm:block">Orders</span>
          <span>Spend</span>
          <span className="hidden md:block">Last paid</span>
          <span className="text-right">Loyalty</span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-[#6E6E6E]">
            0 customers match this filter.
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

              return (
                <Link
                  key={row.customer._id}
                  href={`/admin/customers/${row.customer._id}`}
                  className={`${GRID} bg-white px-4 py-3 text-[13px] transition-colors hover:bg-[#FAFAF8]`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#F4F4F1] text-[11.5px] font-semibold text-[#161616] ring-1 ring-[#E4E4E0]">
                      {initials}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#161616]">{row.customer.name}</p>
                      <p className="truncate text-[12px] text-[#5C5C5C]">{row.customer.email}</p>
                    </div>
                  </div>

                  <span className="tabular hidden font-medium text-[#161616] sm:block">
                    {row.paidOrders}
                  </span>

                  <span className="tabular font-semibold text-[#161616]">
                    {formatCents(row.spendCents)}
                  </span>

                  <span className="tabular hidden text-[12px] text-[#5C5C5C] md:block">
                    {formatRelativeTime(row.lastPaidAt)}
                  </span>

                  <div className="flex justify-end">
                    <LoyaltyBadge paidOrders={row.paidOrders} lastPaidAt={row.lastPaidAt} />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </Card>
    </main>
  );
}
