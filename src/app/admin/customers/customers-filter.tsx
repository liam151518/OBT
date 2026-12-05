"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SelectMenu } from "@/components/desk/ui/primitives";

export function CustomersFilterBar({
  q,
  newsletter,
  campaign,
  sort,
  partner,
  campaigns,
}: {
  q: string;
  newsletter: string;
  campaign: string;
  sort: string;
  partner: string;
  campaigns: string[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState(q);

  const push = (next: {
    q?: string;
    newsletter?: string;
    campaign?: string;
    sort?: string;
    partner?: string;
  }) => {
    const params = new URLSearchParams();
    const nq = next.q !== undefined ? next.q : search;
    const nn = next.newsletter !== undefined ? next.newsletter : newsletter;
    const nc = next.campaign !== undefined ? next.campaign : campaign;
    const ns = next.sort !== undefined ? next.sort : sort;
    const np = next.partner !== undefined ? next.partner : partner;
    if (nq.trim()) params.set("q", nq.trim());
    if (nn && nn !== "all") params.set("newsletter", nn);
    if (nc && nc !== "all") params.set("campaign", nc);
    if (ns && ns !== "recent") params.set("sort", ns);
    if (np && np !== "all") params.set("partner", np);
    const qs = params.toString();
    router.push(qs ? `/admin/customers?${qs}` : "/admin/customers");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        push({ q: search });
      }}
      className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1.4fr_160px_160px_160px_170px]"
    >
      <div className="flex h-9 items-center rounded-[8px] border border-[#E4E4E0] bg-white px-3 focus-within:border-[#C2410C] focus-within:ring-2 focus-within:ring-[#C2410C]/20">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, phone…"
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
        ariaLabel="Newsletter filter"
        value={newsletter}
        onChange={(val) => push({ newsletter: val })}
        options={[
          { value: "all", label: "All subscribers" },
          { value: "opted_in", label: "Newsletter opted-in" },
          { value: "opted_out", label: "Not opted-in" },
        ]}
      />

      <SelectMenu
        ariaLabel="Campaign filter"
        value={campaign}
        onChange={(val) => push({ campaign: val })}
        options={[
          { value: "all", label: "All sources" },
          ...campaigns.map((c) => ({ value: c, label: c })),
        ]}
      />

      <SelectMenu
        ariaLabel="Partner filter"
        value={partner}
        onChange={(val) => push({ partner: val })}
        options={[
          { value: "all", label: "All customers" },
          { value: "linked", label: "Partners" },
          { value: "unlinked", label: "Not a partner" },
        ]}
      />

      <SelectMenu
        ariaLabel="Sort customers"
        value={sort}
        onChange={(val) => push({ sort: val })}
        options={[
          { value: "recent", label: "Last activity" },
          { value: "newest", label: "Newest sign-up" },
          { value: "spend_desc", label: "Highest spend" },
          { value: "orders_desc", label: "Most orders" },
        ]}
      />
    </form>
  );
}
