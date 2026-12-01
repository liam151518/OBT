import { currentUser } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { api } from "../../../convex/_generated/api";
import { DeskRail } from "./desk-rail";

const groups = [
  {
    label: "Sell",
    items: [
      { href: "/admin", label: "Overview" },
      { href: "/admin/orders", label: "Orders", badge: "pack" },
      { href: "/admin/customers", label: "Customers" },
    ],
  },
  {
    label: "Serve",
    items: [
      { href: "/admin/support", label: "Support", badge: "tickets" },
      { href: "/admin/reviews", label: "Reviews", badge: "reviews" },
    ],
  },
  {
    label: "Grow",
    items: [
      { href: "/admin/products", label: "Pricing" },
      { href: "/admin/affiliates", label: "Affiliates" },
      { href: "/admin/payouts", label: "Payouts" },
      { href: "/admin/banners", label: "Banners" },
    ],
  },
];

export async function DeskShell({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  let counts = { toPack: 0, toShip: 0, openTickets: 0, pendingReviews: 0 };
  try {
    counts = await fetchQuery(api.desk.counts, { secret: process.env.CONVEX_SERVER_SECRET ?? "" });
  } catch {
    counts = counts;
  }
  return (
    <div className="desk min-h-screen bg-white text-ink">
      <header className="desk-print-hide sticky top-0 z-30 flex h-16 items-center justify-between border-b border-black/10 bg-white px-4 sm:px-6">
        <Link href="/admin" aria-label="One Body Temple">
          <img src="/obt-wordmark-black.svg" alt="" className="h-7 w-auto" />
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <span className="hidden text-ink/60 sm:inline">{user?.primaryEmailAddress?.emailAddress}</span>
          <Link href="/" className="rounded-full bg-ink px-4 py-2 text-white">Shop</Link>
        </div>
      </header>
      <div className="grid lg:grid-cols-[236px_1fr]">
        <DeskRail
          groups={groups}
          badges={{
            pack: counts.toPack + counts.toShip,
            tickets: counts.openTickets,
            reviews: counts.pendingReviews,
          }}
        />
        <div className="min-w-0 p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
