import Link from "next/link";

export default async function ReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; externalReference?: string }>;
}) {
  const params = await searchParams;
  const paid = params.status === "complete";
  return (
    <main className="mx-auto max-w-lg px-4 pb-16">
      <h1 className="font-serif text-5xl tracking-tight">{paid ? "Payment received" : "Payment not completed"}</h1>
      <p className="mt-4 tabular-nums text-ink/70">{params.externalReference}</p>
      <Link href="/account" className="mt-8 inline-block rounded-full bg-ink px-6 py-3 text-sm font-medium text-white">
        Orders
      </Link>
    </main>
  );
}
