import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { formatCents } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  const { id } = await params;
  if (!userId) return null;
  const data = await fetchQuery(api.checkout.getMine, { userId, orderId: id as Id<"orders"> });
  if (!data) return <p className="p-8">Order not found</p>;
  return (
    <main className="p-6 sm:p-8">
      <h1 className="font-serif text-4xl">{data.order.reference}</h1>
      <p className="mt-2 text-sm text-white/70">{data.order.status}</p>
      <ul className="mt-6 space-y-3">
        {data.lines.map((line) => (
          <li key={line._id} className="flex justify-between text-sm tabular-nums">
            <span>{line.productName} · {line.colorName} · {line.size} × {line.quantity}</span>
            <span>{formatCents(line.lineTotalCents)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 tabular-nums">Delivery {formatCents(data.order.shippingCents ?? 0)}</p>
      <p className="tabular-nums">Total {formatCents(data.order.totalCents)}</p>
    </main>
  );
}
