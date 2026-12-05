import { syncSignedInCustomer } from "@/lib/sync-customer";

export default async function BuyingLayout({ children }: { children: React.ReactNode }) {
  await syncSignedInCustomer();
  return <div className="min-h-screen bg-white text-ink">{children}</div>;
}
