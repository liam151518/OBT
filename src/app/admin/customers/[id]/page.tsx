import { fetchQuery } from "convex/nextjs";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { formatCents } from "@/lib/format";
import { loyaltyWord } from "@/lib/loyalty";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const data = await fetchQuery(api.desk.getCustomer, {
    secret: process.env.CONVEX_SERVER_SECRET ?? "",
    customerId: id as Id<"customers">,
  });
  if (!data) return <p>Not found</p>;
  const paid = data.orders.filter((order) => ["paid", "packing", "shipped", "delivered"].includes(order.status));
  const spend = paid.reduce((sum, order) => sum + order.totalCents, 0);
  const last = paid.map((order) => order.paidAt ?? order.createdAt).sort((a, b) => b - a)[0] ?? null;
  return (
    <main>
      <h1 className="font-serif text-4xl tracking-tight">{data.customer.name}</h1>
      <p>{loyaltyWord(paid.length, last)}</p>
      <a href={`mailto:${data.customer.email}`}>{data.customer.email}</a>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm tabular-nums sm:grid-cols-4">
        <p>Lifetime spend {formatCents(spend)}</p>
        <p>Paid orders {paid.length}</p>
        <p>Average {formatCents(paid.length ? spend / paid.length : 0)}</p>
        <p>Items none</p>
      </div>
      <ul className="mt-6">
        {data.orders.map((order) => (
          <li key={order._id}><a href={`/admin/orders/${order._id}`}>{order.reference} · {order.status}</a></li>
        ))}
      </ul>
    </main>
  );
}
