import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { FounderCertificate } from "@/components/buying/founder-certificate";
import { formatCents } from "@/lib/format";
import { orderStatusLabel } from "@/lib/order-status";

export const dynamic = "force-dynamic";

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  const { id } = await params;
  if (!userId) return null;
  const data = await fetchQuery(api.checkout.getMine, { userId, orderId: id as Id<"orders"> });
  if (!data) return <p>Order not found</p>;
  const address = data.order.address;
  return (
    <main>
      <Link href="/account" className="text-sm underline underline-offset-4">
        Orders
      </Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-serif text-5xl tracking-tight">{data.order.reference}</h1>
        <p className="rounded-full bg-bone px-3 py-1 text-sm">{orderStatusLabel(data.order.status)}</p>
      </div>
      {address ? (
        <p className="mt-4 max-w-md text-sm leading-6 text-ink/70">
          {address.line}, {address.city}, {address.province} {address.postalCode}
        </p>
      ) : null}
      <ul className="mt-8 divide-y divide-black/10 border-y border-black/10">
        {data.lines.map((line) => (
          <li key={line._id} className="flex gap-4 py-4">
            {line.image ? <img src={line.image} alt="" className="h-20 w-16 object-contain" /> : <span className="h-20 w-16 bg-bone" />}
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{line.productName}</span>
              <span className="mt-1 block text-sm text-ink/60">
                {line.founderPack ? "Founder's Pack · " : ""}
                {line.colorName} · {line.size} × {line.quantity}
              </span>
            </span>
            <span className="text-sm tabular-nums">{formatCents(line.lineTotalCents)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-6 max-w-sm space-y-2 text-sm tabular-nums">
        <div className="flex justify-between"><dt>Delivery</dt><dd>{formatCents(data.order.shippingCents ?? 0)}</dd></div>
        <div className="flex justify-between border-t border-black/10 pt-2 text-base">
          <dt>Total</dt>
          <dd className="font-serif text-2xl">{formatCents(data.order.totalCents)}</dd>
        </div>
      </dl>
      {data.lines.filter((line) => line.founderPack).map((line) => (
        <FounderCertificate
          key={line._id}
          reference={data.order.reference ?? "Order"}
          product={line.productName}
          size={line.size}
          colors={line.colorName}
          holder={data.order.payerName}
        />
      ))}
    </main>
  );
}
