import { fetchMutation, fetchQuery } from "convex/nextjs";
import { revalidatePath } from "next/cache";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const data = await fetchQuery(api.desk.getTicket, { secret: process.env.CONVEX_SERVER_SECRET ?? "", ticketId: id as Id<"tickets"> });
  if (!data) return <p>Not found</p>;
  async function reply(formData: FormData) {
    "use server";
    await fetchMutation(api.desk.replyTicket, {
      secret: process.env.CONVEX_SERVER_SECRET ?? "",
      ticketId: id as Id<"tickets">,
      body: String(formData.get("body") ?? ""),
      author: "staff",
    });
    revalidatePath(`/admin/support/${id}`);
  }
  return (
    <main>
      <h1 className="text-2xl font-semibold">{data.ticket.subject}</h1>
      <ul className="mt-4 space-y-3">
        {data.messages.map((message) => (
          <li key={message._id} className="rounded-lg bg-white p-3 ring-1 ring-[#E4E4E0]">
            <p className="text-xs uppercase">{message.author}</p>
            <p>{message.body}</p>
          </li>
        ))}
      </ul>
      <form action={reply} className="mt-4 grid gap-2">
        <textarea name="body" required className="min-h-24 rounded-lg border border-[#E4E4E0] p-3" />
        <button className="w-fit rounded-lg bg-[#161616] px-4 py-2 text-white">Reply</button>
      </form>
    </main>
  );
}
