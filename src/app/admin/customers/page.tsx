import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../convex/_generated/api";
import { formatCents } from "@/lib/format";
import { loyaltyWord } from "@/lib/loyalty";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  await requireStaff();
  const rows = await fetchQuery(api.desk.listCustomers, { secret: process.env.CONVEX_SERVER_SECRET ?? "" });
  return (
    <main>
      <h1 className="font-serif text-4xl tracking-tight">Customers</h1>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_100px_120px_100px] border-b py-2 text-xs text-ink/60">
        <span>Customer</span><span>Orders</span><span>Spend</span><span>Loyalty</span>
      </div>
      {rows.map((row) => (
        <Link key={row.customer._id} href={`/admin/customers/${row.customer._id}`} className="grid grid-cols-[minmax(0,1fr)_100px_120px_100px] border-b py-3 text-sm">
          <span>{row.customer.name}<br />{row.customer.email}</span>
          <span className="tabular-nums">{row.paidOrders}</span>
          <span className="tabular-nums">{formatCents(row.spendCents)}</span>
          <span>{loyaltyWord(row.paidOrders, row.lastPaidAt)}</span>
        </Link>
      ))}
    </main>
  );
}
