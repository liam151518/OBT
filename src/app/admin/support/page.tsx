import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../convex/_generated/api";
import { Card } from "@/components/ui/card";
import { Segmented, StatusPill } from "@/components/desk/ui/primitives";
import { formatRelativeTime } from "@/lib/format";
import { staffClient } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; partner?: string }>;
}) {
  const secret = await staffClient();
  const sp = await searchParams;
  const statusFilter = sp.status ?? "all";
  const q = (sp.q ?? "").trim().toLowerCase();
  const partnerOnly = sp.partner === "1";

  const tickets = await fetchQuery(api.desk.listTickets, { secret });
  const waitingOnUs = tickets.filter((t) => t.status === "open").length;

  const counts = {
    all: tickets.length,
    open: tickets.filter((t) => t.status === "open").length,
    waiting: tickets.filter((t) => t.status === "waiting").length,
    closed: tickets.filter((t) => t.status === "closed").length,
    partner: tickets.filter((t) => Boolean(t.affiliateCode)).length,
  };

  const filtered = tickets.filter((t) => {
    if (partnerOnly && !t.affiliateCode) return false;
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (q) {
      const hay = `${t.subject} ${t.customerName} ${t.customerEmail} ${t.orderReference ?? ""} ${t.affiliateCode ?? ""} ${t.partnerName ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <main className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-[32px] leading-tight tracking-tight text-[#161616]">
            Support
          </h1>
          <span
            className={`tabular inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
              waitingOnUs > 0
                ? "bg-[#C2410C] text-white"
                : "bg-[#F4F4F1] text-[#5C5C5C] ring-1 ring-[#E4E4E0]"
            }`}
          >
            {waitingOnUs} waiting on us
          </span>
        </div>

        <Segmented
          value={partnerOnly ? "partner" : statusFilter}
          options={[
            { value: "all", label: "All", count: counts.all, href: "/admin/support" },
            { value: "open", label: "Open", count: counts.open, href: "/admin/support?status=open" },
            { value: "waiting", label: "Waiting", count: counts.waiting, href: "/admin/support?status=waiting" },
            { value: "closed", label: "Closed", count: counts.closed, href: "/admin/support?status=closed" },
            { value: "partner", label: "Partners", count: counts.partner, href: "/admin/support?partner=1" },
          ]}
        />
      </header>

      <form action="/admin/support" method="GET" className="max-w-md">
        {statusFilter !== "all" ? <input type="hidden" name="status" value={statusFilter} /> : null}
        {partnerOnly ? <input type="hidden" name="partner" value="1" /> : null}
        <input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search subject, buyer, order reference…"
          className="h-9 w-full rounded-[8px] border border-[#E4E4E0] bg-white px-3 text-[13px] text-[#161616] outline-none placeholder:text-[#6E6E6E] focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
        />
      </form>

      <Card className="py-0">
        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-[#6E6E6E]">
            0 support threads in this view.
          </div>
        ) : (
          <div className="divide-y divide-[#E4E4E0]">
            {filtered.map((ticket) => (
              <Link
                key={ticket._id}
                href={`/admin/support/${ticket._id}`}
                className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-3.5 text-[13px] transition-colors hover:bg-[#FAFAF8]"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-semibold text-[#161616]">{ticket.subject}</span>
                    {ticket.orderReference ? (
                      <span className="tabular rounded-[5px] bg-[#F4F4F1] px-2 py-0.5 text-[11px] font-medium text-[#161616]">
                        {ticket.orderReference}
                      </span>
                    ) : null}
                    {ticket.affiliateCode ? (
                      <span className="rounded-[5px] bg-[#FFF7ED] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#9A3412] ring-1 ring-inset ring-[#FED7AA]">
                        {ticket.affiliateCode}
                        {ticket.partnerName ? ` · ${ticket.partnerName}` : ""}
                      </span>
                    ) : null}
                    {ticket.autoAnswered && !ticket.firstResponseAt ? (
                      <span className="rounded-[5px] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#1E40AF]">
                        AI auto-replied
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-[12px] text-[#5C5C5C]">
                    {ticket.customerName}
                    {ticket.preview ? ` · ${ticket.preview}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="tabular text-[11.5px] text-[#6E6E6E]">
                    {ticket.messageCount} {ticket.messageCount === 1 ? "msg" : "msgs"} ·{" "}
                    {formatRelativeTime(ticket.updatedAt)}
                  </span>
                  <StatusPill status={ticket.status} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </main>
  );
}
