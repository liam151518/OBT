import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../convex/_generated/api";
import { formatCents } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

const GRID = "grid grid-cols-[minmax(0,1fr)_128px_84px] sm:grid-cols-[minmax(0,1fr)_140px_128px_84px]";

export default async function OrdersPage() {
  await requireStaff();
  const rows = await fetchQuery(api.checkout.listForDesk, { secret: process.env.CONVEX_SERVER_SECRET ?? "" });
  const toPack = rows.filter((row) => row.order.status === "paid" || row.order.status === "packing").length;
  return (
    <main>
      <h1 className="text-2xl font-semibold">Orders</h1>
      <p className="mt-1 text-sm">{toPack} to pack</p>
      <div className={`${GRID} mt-4 border-b border-[#E4E4E0] py-2 text-xs text-[#5C5C5C]`}>
        <span>Order</span><span>Status</span><span>Total</span>
      </div>
      {rows.map((row) => (
        <Link key={row.order._id} href={`/admin/orders/${row.order._id}`} className={`${GRID} border-b border-[#E4E4E0] py-3 text-sm`}>
          <span>{row.order.reference ?? row.order._id} · {row.lines.length} items</span>
          <span>{row.order.status}</span>
          <span className="tabular-nums">{formatCents(row.order.totalCents)}</span>
        </Link>
      ))}
    </main>
  );
}
