import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../convex/_generated/api";
import { getAllProducts } from "@/data/products";
import { Card } from "@/components/ui/card";
import { StatusPill } from "@/components/desk/ui/primitives";
import { formatCents, formatRelativeTime } from "@/lib/format";
import { staffClient } from "@/lib/session";
import { OrdersFilterBar } from "./orders-filter";

export const dynamic = "force-dynamic";

const GRID =
  "grid items-center gap-3 grid-cols-[minmax(0,1fr)_128px_84px] sm:grid-cols-[minmax(0,1fr)_140px_128px_84px] md:grid-cols-[minmax(0,1fr)_140px_128px_92px_92px]";

const FALLBACK_THUMBS = new Map(getAllProducts().map((p) => [p.slug, p.representative.src]));

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; campaign?: string; sort?: string }>;
}) {
  const secret = await staffClient();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const status = sp.status ?? "all";
  const campaign = sp.campaign ?? "all";
  const sort = sp.sort ?? "newest";

  const rows = await fetchQuery(api.checkout.listForDesk, { secret });
  const toPackCount = rows.filter(
    (row) => row.order.status === "paid" || row.order.status === "packing",
  ).length;

  const campaignOptions = Array.from(
    new Set(
      rows
        .map((r) => {
          const camp = (r.order.campaign ?? {}) as { source?: string };
          return r.order.affiliateCode || camp.source || "";
        })
        .filter(Boolean),
    ),
  );

  const filtered = rows.filter((row) => {
    const o = row.order;
    if (status === "to_fulfil") {
      if (o.status !== "paid" && o.status !== "packing") return false;
    } else if (status !== "all") {
      const norm = o.status === "pending" ? "pending_payment" : o.status;
      if (norm !== status) return false;
    }
    if (campaign !== "all") {
      const camp = (o.campaign ?? {}) as { source?: string };
      const tag = o.affiliateCode || camp.source || "";
      if (tag !== campaign) return false;
    }
    if (q) {
      const needle = q.toLowerCase();
      const hay = [
        o.reference,
        o.payerName,
        o.email,
        o.phone,
        o.address?.city,
        o.address?.province,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (sort === "oldest") return a.order.createdAt - b.order.createdAt;
    if (sort === "total_desc") return b.order.totalCents - a.order.totalCents;
    if (sort === "total_asc") return a.order.totalCents - b.order.totalCents;
    return b.order.createdAt - a.order.createdAt;
  });

  return (
    <main className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-[32px] leading-tight tracking-tight text-[#161616]">
            Orders
          </h1>
          <span
            className={`tabular inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
              toPackCount > 0
                ? "bg-[#C2410C] text-white"
                : "bg-[#F4F4F1] text-[#5C5C5C] ring-1 ring-[#E4E4E0]"
            }`}
          >
            {toPackCount} to pack
          </span>
        </div>
        <span className="tabular text-[12.5px] text-[#5C5C5C]">
          {filtered.length} {filtered.length === 1 ? "order" : "orders"}
        </span>
      </header>

      <OrdersFilterBar
        q={q}
        status={status}
        campaign={campaign}
        sort={sort}
        campaigns={campaignOptions}
      />

      <Card className="py-0">
        <div className={`${GRID} border-b border-[#E4E4E0] bg-[#FAFAF8] px-4 py-2.5 text-[11.5px] font-semibold text-[#5C5C5C]`}>
          <span>Order</span>
          <span className="hidden sm:block">Destination</span>
          <span>Status</span>
          <span className="hidden md:block">Placed</span>
          <span className="text-right">Total</span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-[#6E6E6E]">
            0 orders match this filter.
          </div>
        ) : (
          <div className="divide-y divide-[#E4E4E0]">
            {filtered.map((row) => {
              const firstLine = row.lines[0];
              const thumb =
                firstLine?.image ||
                (firstLine ? FALLBACK_THUMBS.get(firstLine.productSlug) : undefined) ||
                "/products/solid-color-t-shirt-black-1.webp";
              const totalUnits = row.lines.reduce((s, l) => s + l.quantity, 0);

              return (
                <Link
                  key={row.order._id}
                  href={`/admin/orders/${row.order._id}`}
                  className={`${GRID} bg-white px-4 py-3 text-[13px] transition-colors hover:bg-[#FAFAF8]`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={thumb}
                      alt=""
                      width={32}
                      height={40}
                      className="h-[40px] w-[32px] shrink-0 rounded-[4px] border border-[#E4E4E0] bg-white object-contain"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#161616]">
                        {row.order.payerName || row.order.email || "Guest"}
                      </p>
                      <p className="tabular truncate text-[12px] text-[#5C5C5C]">
                        {row.order.reference ?? String(row.order._id).slice(0, 10)} · {totalUnits}{" "}
                        {totalUnits === 1 ? "item" : "items"}
                        {row.order.deliveryMethod === "founder" ? " · Founder visit" : ""}
                      </p>
                    </div>
                  </div>

                  <div className="hidden min-w-0 sm:block">
                    <p className="truncate text-[12.5px] text-[#161616]">
                      {row.order.address?.city || "Unlisted"}
                    </p>
                    <p className="truncate text-[11.5px] text-[#6E6E6E]">
                      {row.order.address?.province || ""}
                    </p>
                  </div>

                  <div>
                    <StatusPill status={row.order.status} />
                  </div>

                  <div className="tabular hidden text-[12px] text-[#5C5C5C] md:block">
                    {formatRelativeTime(row.order.createdAt)}
                  </div>

                  <div className="tabular text-right font-semibold text-[#161616]">
                    {formatCents(row.order.totalCents)}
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
