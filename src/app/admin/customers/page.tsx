import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../convex/_generated/api";
import { Card } from "@/components/ui/card";
import { LoyaltyBadge, StatStrip, StatusPill } from "@/components/desk/ui/primitives";
import { formatCents, formatRelativeTime } from "@/lib/format";
import { staffClient } from "@/lib/session";
import { syncAllClerkCustomers } from "@/lib/sync-customer";
import { CustomersFilterBar } from "./customers-filter";

export const dynamic = "force-dynamic";

// A real table, so every row shares one column grid and cannot drift.
const TH = "px-4 py-2.5 text-left text-[11.5px] font-semibold text-[#5C5C5C] whitespace-nowrap";
const TD = "px-4 py-3 text-[13px] align-middle";
// Fixed widths on the data columns so the pills and labels never wrap.
const COL = {
  customer: "w-[34%] min-w-[260px]",
  orders: "w-[9%]",
  spend: "w-[12%]",
  activity: "w-[15%] whitespace-nowrap",
  standing: "w-[18%]",
  partner: "w-[12%]",
} as const;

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

      {/*
        A plain container, not Card. Card is `flex flex-col gap-3.5 py-4`, and
        Tailwind emits gap-0/py-0 before gap-3.5/py-4, so those overrides lose
        the cascade and leave a white band above the header.
      */}
      <div className="overflow-hidden rounded-[10px] bg-white ring-1 ring-[#E4E4E0]">
        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-[#6E6E6E]">
            {rows.length === 0 ? "No customers yet." : "0 customers match this filter."}
          </div>
        ) : (
          <>
            {/* Desktop: one shared column grid. */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1000px] table-fixed border-collapse">
              <thead>
                <tr className="border-b border-[#E4E4E0] bg-[#FAFAF8]">
                  <th scope="col" className={`${TH} ${COL.customer}`}>Customer</th>
                  <th scope="col" className={`${TH} ${COL.orders} text-right`}>Orders</th>
                  <th scope="col" className={`${TH} ${COL.spend} text-right`}>Spend</th>
                  <th scope="col" className={`${TH} ${COL.activity}`}>Last activity</th>
                  <th scope="col" className={`${TH} ${COL.standing}`}>Standing</th>
                  <th scope="col" className={`${TH} ${COL.partner} text-right`}>Partner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E0]">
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
                  const href = `/admin/customers/${row.customer._id}`;

                  return (
                    <tr
                      key={row.customer._id}
                      className="group bg-white transition-colors hover:bg-[#FAFAF8]"
                    >
                      <td className={`${TD} ${COL.customer}`}>
                        <Link href={href} className="flex min-w-0 items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F4F4F1] text-[12px] font-semibold text-[#161616] ring-1 ring-[#E4E4E0] transition group-hover:bg-[#161616] group-hover:text-white group-hover:ring-[#161616]">
                            {initials}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-[#161616] group-hover:underline">
                              {row.customer.name}
                            </span>
                            <span className="block truncate text-[12px] text-[#5C5C5C]">
                              {row.customer.email}
                            </span>
                            {row.customer.phone ? (
                              <span className="tabular block truncate text-[11.5px] text-[#9E9E98]">
                                {row.customer.phone}
                              </span>
                            ) : null}
                          </span>
                        </Link>
                      </td>

                      <td className={`${TD} ${COL.orders} tabular text-right`}>
                        <Link href={href} className="block">
                          {row.paidOrders > 0 ? (
                            <span className="font-medium text-[#161616]">{row.paidOrders}</span>
                          ) : (
                            <span className="text-[#9E9E98]">0</span>
                          )}
                        </Link>
                      </td>

                      <td className={`${TD} ${COL.spend} tabular text-right`}>
                        <Link href={href} className="block">
                          {row.spendCents > 0 ? (
                            <span className="font-semibold text-[#161616]">
                              {formatCents(row.spendCents)}
                            </span>
                          ) : (
                            <span className="text-[#9E9E98]">—</span>
                          )}
                        </Link>
                      </td>

                      <td className={`${TD} ${COL.activity} tabular text-[12px] text-[#5C5C5C]`}>
                        <Link href={href} className="block">
                          {activityLabel} {formatRelativeTime(lastActivity)}
                        </Link>
                      </td>

                      <td className={`${TD} ${COL.standing}`}>
                        <Link href={href} className="flex flex-wrap items-center gap-1.5">
                          <LoyaltyBadge paidOrders={row.paidOrders} lastPaidAt={row.lastPaidAt} />
                          {row.customer.newsletterOptIn ? (
                            <StatusPill status="active" label="Newsletter" tone="info" />
                          ) : null}
                        </Link>
                      </td>

                      <td className={`${TD} ${COL.partner} text-right`}>
                        <Link href={href} className="block">
                          {row.affiliate ? (
                            <StatusPill
                              status={row.affiliate.status}
                              label={`${row.affiliate.code} · ${row.affiliate.commissionPercent}%`}
                            />
                          ) : (
                            <span className="text-[12px] text-[#9E9E98]">—</span>
                          )}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>

            {/* Mobile: one card per customer, nothing hidden behind a scroll. */}
            <ul className="divide-y divide-[#E4E4E0] lg:hidden">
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
                  <li key={row.customer._id}>
                    <Link
                      href={`/admin/customers/${row.customer._id}`}
                      className="block px-4 py-3.5 transition-colors active:bg-[#FAFAF8]"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F4F4F1] text-[12px] font-semibold text-[#161616] ring-1 ring-[#E4E4E0]">
                          {initials}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-semibold text-[#161616]">
                            {row.customer.name}
                          </p>
                          <p className="truncate text-[12px] text-[#5C5C5C]">
                            {row.customer.email}
                          </p>
                          {row.customer.phone ? (
                            <p className="tabular truncate text-[11.5px] text-[#9E9E98]">
                              {row.customer.phone}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <dl className="mt-3 grid grid-cols-3 gap-2 rounded-[8px] bg-[#FAFAF8] px-3 py-2">
                        <div>
                          <dt className="text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E6E]">
                            Orders
                          </dt>
                          <dd className="tabular text-[13px] font-medium text-[#161616]">
                            {row.paidOrders}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E6E]">
                            Spend
                          </dt>
                          <dd className="tabular text-[13px] font-semibold text-[#161616]">
                            {row.spendCents > 0 ? formatCents(row.spendCents) : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10.5px] uppercase tracking-[0.08em] text-[#6E6E6E]">
                            {activityLabel}
                          </dt>
                          <dd className="tabular text-[13px] text-[#5C5C5C]">
                            {formatRelativeTime(lastActivity)}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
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
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      <p className="text-[12px] text-[#6E6E6E]">
        Open a customer to make them a partner or change their code.
      </p>
    </main>
  );
}
