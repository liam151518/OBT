import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { BackLink, SelectMenu, StatusPill } from "@/components/desk/ui/primitives";
import { formatDateTime } from "@/lib/format";
import { staffClient } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const secret = await staffClient();
  const { id } = await params;
  const data = await fetchQuery(api.desk.getTicket, {
    secret,
    ticketId: id as Id<"tickets">,
  });

  if (!data) {
    return (
      <main className="space-y-4">
        <BackLink href="/admin/support" label="Support" />
        <p className="text-sm text-[#5C5C5C]">Ticket not found.</p>
      </main>
    );
  }

  async function reply(formData: FormData) {
    "use server";
    const s = await staffClient();
    const body = String(formData.get("body") ?? "").trim();
    const nextStatus = String(formData.get("nextStatus") || "waiting") as "open" | "waiting" | "closed";
    if (!body) return;
    await fetchMutation(api.desk.replyTicket, {
      secret: s,
      ticketId: id as Id<"tickets">,
      body,
      author: "staff",
      nextStatus,
    });
    revalidatePath(`/admin/support/${id}`);
    revalidatePath("/admin/support");
    revalidatePath("/admin");
  }

  async function changeStatus(status: "open" | "waiting" | "closed") {
    "use server";
    const s = await staffClient();
    await fetchMutation(api.desk.setTicketStatus, {
      secret: s,
      ticketId: id as Id<"tickets">,
      status,
    });
    revalidatePath(`/admin/support/${id}`);
    revalidatePath("/admin/support");
    revalidatePath("/admin");
  }

  const { ticket, messages, customer, order } = data;

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <BackLink href="/admin/support" label="Support" />
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <h1 className="font-serif text-[28px] leading-tight tracking-tight text-[#161616]">
              {ticket.subject}
            </h1>
            <StatusPill status={ticket.status} />
            {order ? (
              <Link
                href={`/admin/orders/${order._id}`}
                className="tabular rounded-[6px] border border-[#E4E4E0] bg-white px-2.5 py-0.5 text-[12px] font-medium text-[#161616] hover:bg-[#F4F4F1]"
              >
                Order {order.reference ?? order._id}
              </Link>
            ) : null}
          </div>
          <p className="text-[12.5px] text-[#5C5C5C]">
            {customer ? (
              <Link href={`/admin/customers/${customer._id}`} className="font-medium text-[#161616] underline">
                {customer.name}
              </Link>
            ) : (
              <span>{ticket.email ?? "Guest"}</span>
            )}
            {ticket.email ? ` · ${ticket.email}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["open", "waiting", "closed"] as const).map((st) => (
            <form key={st} action={changeStatus.bind(null, st)}>
              <button
                type="submit"
                className={`h-8 rounded-[8px] px-3 text-[12px] font-medium capitalize transition ${
                  ticket.status === st
                    ? "bg-[#161616] text-white"
                    : "border border-[#E4E4E0] bg-white text-[#5C5C5C] hover:text-[#161616]"
                }`}
              >
                {st}
              </button>
            </form>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Conversation</CardTitle>
          <span className="tabular text-[12px] text-[#5C5C5C]">
            Opened {formatDateTime(ticket.createdAt)}
          </span>
        </CardHeader>
        <CardContent className="space-y-3">
          {messages.map((message) => {
            const isStaff = message.author === "staff";
            const isAi = message.author === "ai";
            return (
              <div
                key={message._id}
                className={`rounded-[8px] border p-4 text-[13px] ${
                  isStaff
                    ? "ml-4 border-[#161616]/15 bg-[#FAFAF8] sm:ml-12"
                    : isAi
                      ? "ml-4 border-[#BFDBFE] bg-[#EFF6FF]/60 sm:ml-12"
                      : "mr-4 border-[#E4E4E0] bg-white sm:mr-12"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="font-semibold uppercase tracking-[0.08em] text-[#161616]">
                    {isStaff ? "Staff" : isAi ? "AI auto-responder (excluded from SLA)" : customer?.name ?? "Customer"}
                  </span>
                  <span className="tabular text-[#6E6E6E]">{formatDateTime(message.createdAt)}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap leading-6 text-[#161616]">{message.body}</p>
              </div>
            );
          })}
        </CardContent>
        <CardFooter>
          <span>
            {ticket.firstResponseAt
              ? `First human reply ${formatDateTime(ticket.firstResponseAt)}`
              : "Awaiting first human staff response"}
          </span>
          <span>SLA target: under 4h</span>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Send staff reply</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={reply} className="space-y-3">
            <textarea
              name="body"
              required
              rows={4}
              placeholder="Write a clear, direct reply…"
              className="w-full rounded-[8px] border border-[#E4E4E0] bg-white p-3.5 text-[13px] text-[#161616] outline-none placeholder:text-[#6E6E6E] focus:border-[#C2410C] focus:ring-2 focus:ring-[#C2410C]/20"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[12.5px] text-[#5C5C5C]">
                <span>After sending:</span>
                <div className="w-44">
                  <SelectMenu
                    name="nextStatus"
                    defaultValue="waiting"
                    options={[
                      { value: "waiting", label: "Mark waiting on buyer" },
                      { value: "closed", label: "Close ticket" },
                      { value: "open", label: "Keep open" },
                    ]}
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-[8px] bg-[#C2410C] px-4 text-[13px] font-medium text-white transition hover:bg-[#A33509]"
              >
                Send reply
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
