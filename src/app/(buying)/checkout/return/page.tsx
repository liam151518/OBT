import Link from "next/link";
import { BuyingHeader } from "@/components/buying/buying-chrome";

export default async function ReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; externalReference?: string }>;
}) {
  const params = await searchParams;
  const paid = params.status === "complete";
  return (
    <>
      <BuyingHeader step="confirmation" />
      <main className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-3xl bg-bone p-8 sm:p-10">
          <h1 className="font-serif text-5xl tracking-tight">{paid ? "Payment received" : "Payment not completed"}</h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-ink/70">
            {paid
              ? "We have the return from checkout. The order is marked paid only after the payment provider confirms the amount."
              : "Nothing was collected. You can return to checkout and try again."}
          </p>
          {params.externalReference ? (
            <p className="mt-6 inline-flex rounded-full bg-white px-4 py-2 text-sm tabular-nums">{params.externalReference}</p>
          ) : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/account" className="inline-flex h-12 items-center rounded-full bg-ink px-6 text-sm font-medium text-white">
              View orders
            </Link>
            {!paid ? (
              <Link href="/checkout" className="inline-flex h-12 items-center rounded-full border border-black/15 px-6 text-sm">
                Return to checkout
              </Link>
            ) : null}
          </div>
        </div>
      </main>
    </>
  );
}
