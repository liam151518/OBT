import { fetchQuery } from "convex/nextjs";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PrintSlip({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  const data = await fetchQuery(api.checkout.getForDesk, {
    secret: process.env.CONVEX_SERVER_SECRET ?? "",
    orderId: id as Id<"orders">,
  });
  if (!data) return null;
  const address = data.order.address;
  return (
    <article className="desk-print-sheet bg-white p-8 text-black">
      <img src="/obt-wordmark-black.svg" alt="" className="h-8 w-auto" />
      <h1 className="mt-6 text-2xl">Ship to</h1>
      <p>{data.order.payerName}</p>
      <p>{address?.line}</p>
      <p>{address?.city} {address?.province} {address?.postalCode}</p>
      <p className="mt-4">Packed: ________</p>
      <table className="mt-6 w-full text-left text-sm">
        <thead><tr><th>Qty</th><th></th><th>Item</th></tr></thead>
        <tbody>
          {data.lines.map((line) => (
            <tr key={line._id}>
              <td>{line.quantity}</td>
              <td className="h-4 w-4 border border-black" />
              <td>{line.founderPack ? "Founder's Pack · " : ""}{line.productName} · {line.colorName} · {line.size}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
