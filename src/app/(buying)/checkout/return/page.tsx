import Link from "next/link";
import { DarkBar } from "@/components/dark/chrome";

export default async function ReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; externalReference?: string }>;
}) {
  const params = await searchParams;
  const paid = params.status === "complete";
  return (
    <>
      <DarkBar backHref="/shop" backLabel="Shop" section="Payment" count={0} />
      <main className="mx-auto max-w-lg px-4 py-16">
        <h1 className="font-serif text-4xl">{paid ? "Paid" : "Payment not completed"}</h1>
        <p className="mt-4 tabular-nums">{params.externalReference}</p>
        <Link href="/account" className="mt-8 inline-block rounded-xl bg-[#C2410C] px-4 py-3 text-[#0A0A0A]">
          Orders
        </Link>
      </main>
    </>
  );
}
