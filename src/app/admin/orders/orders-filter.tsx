"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SelectMenu } from "@/components/desk/ui/primitives";

export function OrdersFilterBar({
  q,
  status,
  campaign,
  sort,
  campaigns,
}: {
  q: string;
  status: string;
  campaign: string;
  sort: string;
  campaigns: string[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState(q);

  const push = (next: { q?: string; status?: string; campaign?: string; sort?: string }) => {
    const params = new URLSearchParams();
    const nq = next.q !== undefined ? next.q : search;
    const ns = next.status !== undefined ? next.status : status;
    const nc = next.campaign !== undefined ? next.campaign : campaign;
    const nsort = next.sort !== undefined ? next.sort : sort;
    if (nq.trim()) params.set("q", nq.trim());
    if (ns && ns !== "all") params.set("status", ns);
    if (nc && nc !== "all") params.set("campaign", nc);
    if (nsort && nsort !== "newest") params.set("sort", nsort);
    const qs = params.toString();
    router.push(qs ? `/admin/orders?${qs}` : "/admin/orders");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        push({ q: search });
      }}
      className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.4fr_180px_180px_170px]"
    >
      <div className="flex h-9 items-center rounded-[8px] border border-[#E4E4E0] bg-white px-3 focus-within:border-[#C2410C] focus-within:ring-2 focus-within:ring-[#C2410C]/20">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search reference, buyer, email, city…"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-[#161616] outline-none placeholder:text-[#6E6E6E]"
        />
        {search ? (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              push({ q: "" });
            }}
            className="ml-2 text-xs text-[#6E6E6E] hover:text-[#161616]"
          >
            Clear
          </button>
        ) : null}
      </div>

      <SelectMenu
        ariaLabel="Filter by status"
        value={status}
        onChange={(val) => push({ status: val })}
        options={[
          { value: "all", label: "All statuses" },
          { value: "to_fulfil", label: "To pack & ship" },
          { value: "pending_payment", label: "Awaiting payment" },
          { value: "paid", label: "Paid" },
          { value: "packing", label: "Packing" },
          { value: "shipped", label: "Shipped" },
          { value: "delivered", label: "Delivered" },
          { value: "refund_needed", label: "Refund needed" },
          { value: "cancelled", label: "Cancelled" },
        ]}
      />

      <SelectMenu
        ariaLabel="Filter by campaign"
        value={campaign}
        onChange={(val) => push({ campaign: val })}
        options={[
          { value: "all", label: "All sources" },
          ...campaigns.map((c) => ({ value: c, label: c })),
        ]}
      />

      <SelectMenu
        ariaLabel="Sort orders"
        value={sort}
        onChange={(val) => push({ sort: val })}
        options={[
          { value: "newest", label: "Newest first" },
          { value: "oldest", label: "Oldest first" },
          { value: "total_desc", label: "Highest total" },
          { value: "total_asc", label: "Lowest total" },
        ]}
      />
    </form>
  );
}
