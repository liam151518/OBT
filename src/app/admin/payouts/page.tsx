import { requireStaff } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PayoutsPage() {
  await requireStaff();
  return (
    <main>
      <h1 className="font-serif text-4xl tracking-tight">Payouts</h1>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm tabular-nums sm:grid-cols-4">
        <p>Requested 0</p>
        <p>Paid out R0</p>
        <p>Credit bonus R0</p>
        <p>Discount given R0</p>
      </div>
    </main>
  );
}
