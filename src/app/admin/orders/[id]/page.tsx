import { fetchMutation, fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { formatCents } from "@/lib/format";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const data = await fetchQuery(api.checkout.getForDesk, {
    secret: process.env.CONVEX_SERVER_SECRET ?? "",
    orderId: id as Id<"orders">,
  });
  if (!data) return <p>Order not found</p>;
  async function move(status: string) {
    "use server";
    await fetchMutation(api.checkout.setStatus, {
      secret: process.env.CONVEX_SERVER_SECRET ?? "",
      orderId: id as Id<"orders">,
      status,
    });
    revalidatePath(`/admin/orders/${id}`);
  }
  return (
    <main className="space-y-4">
      <h1 className="font-serif text-4xl tracking-tight">{data.order.reference}</h1>
      <p>{data.order.status}</p>
      <p>{data.order.address ? `${data.order.address.line}, ${data.order.address.city}, ${data.order.address.province} ${data.order.address.postalCode}` : "No address"}</p>
      {data.lines.map((line) => (
        <p key={line._id} className="flex justify-between text-sm tabular-nums">
          <span>{line.productName}{line.founderPack ? " · Founder's Pack" : ""} · {line.colorName} · {line.size} × {line.quantity}</span>
          <span>{formatCents(line.lineTotalCents)}</span>
        </p>
      ))}
      <p className="tabular-nums">Collected {formatCents(data.order.totalCents)}</p>
      <form action={move.bind(null, "packing")}><button className="rounded-lg border px-3 py-2 text-sm">Mark packing</button></form>
      <Link href={`/admin/orders/${id}/print`}>Delivery slip</Link>
    </main>
  );
}
