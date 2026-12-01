import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../convex/_generated/api";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SupportPage() {
  await requireStaff();
  const tickets = await fetchQuery(api.desk.listTickets, { secret: process.env.CONVEX_SERVER_SECRET ?? "" });
  const waiting = tickets.filter((ticket) => ticket.status === "open").length;
  return (
    <main>
      <h1 className="font-serif text-4xl tracking-tight">Support</h1>
      <p className="text-sm">{waiting} waiting on us</p>
      <ul className="mt-4 divide-y">
        {tickets.map((ticket) => (
          <li key={ticket._id}><Link href={`/admin/support/${ticket._id}`}>{ticket.subject} · {ticket.status}</Link></li>
        ))}
      </ul>
    </main>
  );
}
