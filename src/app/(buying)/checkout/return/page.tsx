import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../../../convex/_generated/api";
import { BuyingHeader } from "@/components/buying/buying-chrome";
import { formatCents } from "@/lib/format";
import { orderStatusLabel } from "@/lib/order-status";
import { ReturnEffects } from "./return-effects";

export const dynamic = "force-dynamic";

export default async function ReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; externalReference?: string }>;
}) {
  const params = await searchParams;
  const { userId } = await auth();
  const completed = params.status === "complete";
  const order = params.externalReference
    ? await fetchQuery(api.checkout.getByReferenceForUser, {
        userId: userId ?? undefined,
        reference: params.externalReference,
      }).catch(() => null)
    : null;

  return (
    <>
      <BuyingHeader step="confirmation" />
      <ReturnEffects
        completed={completed}
        reference={order?.reference ?? params.externalReference}
        totalCents={order?.totalCents}
      />
      <main className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-2xl border border-black/10 bg-bone p-8 sm:p-10">
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">
            {completed ? "Order recorded" : "Payment incomplete"}
          </h1>

          <p className="mt-3 text-sm leading-6 text-ink/75">
            {completed
              ? "Your order is logged and settles to paid once Stitch confirms the exact amount."
              : "Nothing was collected. Your bag is intact so you can return to checkout."}
          </p>

          {order ? (
            <dl className="tabular mt-6 space-y-2 rounded-xl bg-white p-4 text-sm ring-1 ring-black/10">
              <div className="flex justify-between">
                <dt className="text-ink/60">Reference</dt>
                <dd className="font-mono font-semibold">{order.reference}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink/60">Status</dt>
                <dd>{orderStatusLabel(order.status)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink/60">Delivery</dt>
                <dd className="capitalize">
                  {order.deliveryMethod ?? "standard"} (
                  {order.shippingCents === 0 ? "Free" : formatCents(order.shippingCents)})
                </dd>
              </div>
              <div className="flex justify-between border-t border-black/10 pt-2 font-semibold">
                <dt>Total</dt>
                <dd>{formatCents(order.totalCents)}</dd>
              </div>
            </dl>
          ) : params.externalReference ? (
            <p className="tabular mt-6 inline-flex rounded-xl bg-white px-4 py-2 font-mono text-sm font-semibold ring-1 ring-black/10">
              {params.externalReference}
            </p>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/account"
              className="inline-flex h-11 items-center rounded-xl bg-ink px-6 text-sm font-medium text-white"
            >
              View orders
            </Link>
            {!completed ? (
              <Link
                href="/checkout"
                className="inline-flex h-11 items-center rounded-xl border border-black/15 bg-white px-6 text-sm font-medium"
              >
                Return to checkout
              </Link>
            ) : (
              <Link
                href="/shop"
                className="inline-flex h-11 items-center rounded-xl border border-black/15 bg-white px-6 text-sm font-medium"
              >
                Back to shop
              </Link>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
