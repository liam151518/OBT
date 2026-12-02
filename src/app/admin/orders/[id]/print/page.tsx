import { fetchQuery } from "convex/nextjs";
import { api } from "../../../../../../convex/_generated/api";
import type { Id } from "../../../../../../convex/_generated/dataModel";
import { BackLink } from "@/components/desk/ui/primitives";
import { formatShortDate } from "@/lib/format";
import { staffClient } from "@/lib/session";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";

export default async function PrintSlip({ params }: { params: Promise<{ id: string }> }) {
  const secret = await staffClient();
  const { id } = await params;
  const data = await fetchQuery(api.checkout.getForDesk, {
    secret,
    orderId: id as Id<"orders">,
  });
  if (!data) return null;

  const { order, lines } = data;
  const address = order.address;

  return (
    <div className="space-y-4">
      <div className="desk-print-hide flex items-center justify-between">
        <BackLink href={`/admin/orders/${id}`} label="Order detail" />
        <PrintButton />
      </div>

      <article className="desk-print-sheet mx-auto max-w-2xl rounded-[10px] border border-[#E4E4E0] bg-white p-8 text-black print:max-w-none print:rounded-none print:border-0">
        <div className="flex items-start justify-between border-b border-black pb-6">
          <img src="/obt-wordmark-black.svg" alt="One Body Temple" className="h-8 w-auto" />
          <div className="text-right text-sm tabular">
            <p className="font-semibold">{order.reference ?? id}</p>
            <p className="text-black/70">{formatShortDate(order.createdAt)}</p>
            <p className="mt-1 text-xs uppercase tracking-wider">
              Delivery: {order.deliveryMethod ?? "standard"}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <h1 className="text-xs font-semibold uppercase tracking-[0.14em] text-black/60">
              Ship to
            </h1>
            <p className="mt-1.5 text-base font-semibold">{order.payerName}</p>
            {address ? (
              <>
                <p className="text-sm">{address.line}</p>
                <p className="text-sm">
                  {address.city}, {address.province} {address.postalCode}
                </p>
              </>
            ) : null}
            {order.phone ? <p className="mt-1 text-sm tabular">Tel: {order.phone}</p> : null}
            {order.email ? <p className="text-xs text-black/70">{order.email}</p> : null}
          </div>

          <div className="flex flex-col justify-between rounded border border-black/25 p-4 text-sm">
            <p className="font-medium">Packer verification</p>
            <p className="mt-4">Packed: ________________________</p>
            <p className="mt-2 text-xs text-black/65">
              Tick every square below once each piece and size is checked into the parcel.
            </p>
          </div>
        </div>

        <table className="mt-8 w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b-2 border-black text-xs uppercase tracking-wider">
              <th className="w-12 py-2">✓</th>
              <th className="w-16 py-2">Qty</th>
              <th className="py-2">Piece & variant</th>
              <th className="w-20 py-2 text-right">Size</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/20">
            {lines.map((line) => (
              <tr key={line._id}>
                <td className="py-3">
                  <span className="inline-block h-4 w-4 border border-black" aria-label="Pack check square" />
                </td>
                <td className="tabular py-3 font-semibold">{line.quantity}</td>
                <td className="py-3">
                  <span className="font-medium">
                    {line.founderPack ? "Founder's Pack (all colours + certificate) · " : ""}
                    {line.productName}
                  </span>
                  <span className="block text-xs text-black/70">{line.colorName}</span>
                </td>
                <td className="py-3 text-right font-semibold">{line.size}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <footer className="mt-10 border-t border-black/20 pt-4 text-xs text-black/70">
          Your body is a temple. Honor it through how you live. · onebodytemple.co.za
        </footer>
      </article>
    </div>
  );
}
